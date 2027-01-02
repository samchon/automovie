import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartLeaf,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
  IAutoMovieRigCoupling,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import { BOW_COLORS } from "./BOW_COLORS";
import { BOW_CROSSBOW } from "./BOW_CROSSBOW";
import { BOW_HAND_SPECS } from "./BOW_HAND_SPECS";
import { BOW_REFERENCE } from "./BOW_REFERENCE";

type Measure = IAutoMovieModelDeclaration.IBind<number, string>;
type Kind = "longbow" | "recurve" | "horseBow" | "crossbow";
type Colored = keyof typeof BOW_COLORS;

const IDENTITY_Q: readonly [number, number, number, number] = [0, 0, 0, 1];
const Y_TO_POS_X: readonly [number, number, number, number] = [-0.5, -0.5, -0.5, 0.5];
const Y_TO_NEG_X: readonly [number, number, number, number] = [0.5, -0.5, 0.5, 0.5];
const Y_TO_POS_Z: readonly [number, number, number, number] = [Math.SQRT1_2, 0, 0, Math.SQRT1_2];
const Y_TO_NEG_Z: readonly [number, number, number, number] = [-Math.SQRT1_2, 0, 0, Math.SQRT1_2];
const Y_TO_NEG_Y: readonly [number, number, number, number] = [1, 0, 0, 0];

const scaled = (factor: number, value: Measure): Measure =>
  AutoMovieArchetypeMeasure.product([factor, value]);

const portAt = (
  xyz: readonly [Measure, Measure, Measure],
  accepts: "base" | "support" | "both",
  xyzw: readonly [number, number, number, number] = IDENTITY_Q,
) => AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion(xyz, xyzw), accepts);

const frameAt = (
  xyz: readonly [Measure, Measure, Measure],
  xyzw: readonly [number, number, number, number] = IDENTITY_Q,
) => AutoMovieArchetypeLocalFrame.quaternion(xyz, xyzw);

/** Sear coupling catching a drawn string until its trigger passes the release threshold. */
function caughtUntil(
  drawn: string,
  by: string,
  freed: Measure,
  notches: readonly Measure[],
): IAutoMovieModelDeclaration.INode<IAutoMovieRigCoupling, string> {
  return {
    type: "sum",
    id: `${drawn}Sear`,
    terms: [
      {
        coordinate: { of: drawn },
        factor: 1,
        table: {
          rows: [0, ...notches].map((at, value) => ({ at, value })),
        },
      },
    ],
    range: { least: 0, most: notches.length },
    while: [{ coordinate: { of: by }, range: { least: 0, most: freed } }],
    oneWay: { toward: "greater", pitch: 1 },
  };
}

/** Push coupling linking the cranequin crank turns to the crossbow string draw stroke. */
function pushedBy(
  pushed: string,
  by: string,
  way: Measure,
  stroke: Measure,
): IAutoMovieModelDeclaration.INode<IAutoMovieRigCoupling, string> {
  return {
    type: "sum",
    id: `${pushed}Push`,
    terms: [
      {
        coordinate: { of: pushed },
        factor: 1,
        table: { rows: [{ at: 0, value: 0 }, { at: way, value: 1 }] },
      },
      {
        coordinate: { of: by },
        factor: -1,
        table: { rows: [{ at: 0, value: 0 }, { at: stroke, value: 1 }] },
      },
    ],
    range: { least: 0, most: 1 },
  };
}

/**
 * Declare a stage hand bow or crossbow using pure two-layer declarations.
 *
 * Restores the original follower limbs, tensioned string lines, coupled limb
 * free-bends, crossbow sear (`caughtUntil`) and cranequin (`pushedBy`) rig
 * couplings, all grip/rest/nock/butt/rail/foreEnd/stirrup/triggerFace/crankGrip
 * sites, weight overrides and color overrides.
 */
export function declareBowPart(input: {
  readonly kind?: Kind;
  readonly spanning?: "cranequin" | "stirrup";
  readonly length?: Measure;
  readonly drawTravel?: Measure;
  readonly triggerTravel?: Measure;
  readonly limbFlex?: Measure;
  readonly brace?: Measure;
  readonly kg?: Measure;
  readonly material?: string;
  readonly partWeight?: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Weight, string>;
  readonly totalKg?: number;
  readonly colors?: Readonly<Partial<Record<Colored, string>>>;
} = {}): IAutoMoviePartAssembly {
  const kind: Kind = input.kind ?? "longbow";
  const isCrossbow: boolean = kind === "crossbow";
  const hasCranequin: boolean = isCrossbow && (input.spanning ?? "cranequin") === "cranequin";
  const length: Measure = input.length ?? (isCrossbow ? 0.85 : 1.8);
  const drawTravel: Measure = input.drawTravel ?? (isCrossbow ? 0.28 : 0.55);
  const triggerTravel: Measure = input.triggerTravel ?? BOW_REFERENCE.crossbow.triggerTravel;
  const limbFlex: Measure = input.limbFlex ?? 28;
  const brace: Measure = input.brace ?? 0;
  const material: string = input.material ?? "wood";
  const colors: Readonly<Record<Colored, string>> = { ...BOW_COLORS, ...input.colors };
  const totalMass: Measure = input.kg ?? (isCrossbow ? 2.8 : 0.9);
  const useAllocated: boolean = input.totalKg !== undefined;
  const hasCustomRiserWeight: boolean = input.partWeight !== undefined;
  const riserFraction: number = !isCrossbow ? 0.4 : hasCranequin ? 0.45 : 0.55;
  const limbFraction: number = !isCrossbow ? 0.3 : hasCranequin ? 0.18 : 0.2;
  const triggerFraction: number = hasCranequin ? 0.04 : 0.05;
  const crankFraction: number = 0.15;

  const childWeight = (
    allocatedShare: number,
    massFraction: number,
    density: number,
  ): IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Weight, string> =>
    useAllocated
      ? { type: "allocated", share: allocatedShare }
      : hasCustomRiserWeight
        ? { type: "density", kgPerM3: density }
        : { type: "measured", kg: scaled(massFraction, totalMass) };

  const riserWeight =
    input.partWeight ??
    (useAllocated
      ? { type: "measured" as const, kg: totalMass }
      : { type: "measured" as const, kg: scaled(riserFraction, totalMass) });

  const halfLen: Measure = scaled(0.5, length);
  const limbLen: Measure = scaled(0.4, length);

  const riserBlock = AutoMovieArchetypeBlock.part({
    width: isCrossbow ? 0.05 : 0.035,
    height: isCrossbow ? 0.06 : scaled(0.2, length),
    depth: isCrossbow ? length : 0.035,
    matter: {
      material,
      color: isCrossbow ? colors.stock : colors.riser,
      weight: riserWeight,
    },
  });
  const riser: IAutoMoviePartLeaf = {
    ...riserBlock,
    ports: {
      base: portAt([0, 0, 0], "base"),
      stringTrack: portAt([0, 0, brace], "support", Y_TO_POS_Z),
      upperMount: portAt([0, scaled(0.1, length), 0], "support", Y_TO_POS_X),
      lowerMount: portAt([0, scaled(-0.1, length), 0], "support", Y_TO_NEG_X),
      ...(isCrossbow ? { triggerMount: portAt([0, -0.03, scaled(0.25, length)], "support") } : {}),
      crankMount: portAt([0.04, 0.02, scaled(0.2, length)], "support", Y_TO_POS_X),
    },
    sites: {
      grip: {
        frame: frameAt([0, 0, 0], Y_TO_POS_Z),
        surface: { type: "rectangle", width: 0.035, depth: 0.12 },
        material,
      },
      rest: {
        frame: frameAt([0.02, 0.02, 0]),
        surface: { type: "rectangle", width: 0.02, depth: 0.06 },
        material,
      },
      ...(isCrossbow
        ? {
            foreEnd: {
              frame: frameAt([0, -0.03, scaled(0.3, length)], Y_TO_NEG_Y),
              surface: { type: "rectangle", width: 0.05, depth: 0.16 },
              material,
            },
            butt: {
              frame: frameAt([0, 0, scaled(-0.5, length)], Y_TO_NEG_Z),
              surface: { type: "rectangle", width: 0.05, depth: 0.1 },
              material,
            },
            rail: {
              frame: frameAt([0, 0.03, 0]),
              surface: { type: "rectangle", width: 0.03, depth: halfLen },
              material,
            },
            stirrup: {
              frame: frameAt([0, 0, halfLen], Y_TO_POS_Z),
              surface: { type: "rectangle", width: 0.12, depth: 0.03 },
              material: "steel",
            },
          }
        : {}),
    },
  };

  const nockBlock = AutoMovieArchetypeBlock.part({
    width: 0.01,
    height: 0.01,
    depth: 0.01,
    matter: {
      material: "cord",
      color: colors.nock,
      weight: { type: "drawing" },
    },
  });
  const nockCarriage: IAutoMoviePartLeaf = {
    ...nockBlock,
    ports: { track: portAt([0, 0, 0], "base", Y_TO_POS_Z) },
    sites: {
      nock: {
        frame: frameAt([0, 0, 0], Y_TO_POS_Z),
        surface: { type: "point" },
      },
    },
  };

  const limb = (nameSign: 1 | -1): IAutoMoviePartLeaf => {
    const block = AutoMovieArchetypeBlock.part({
      width: 0.03,
      height: limbLen,
      depth: 0.015,
      matter: {
        material,
        color: colors.limbs,
        weight: childWeight(1, limbFraction, 700),
      },
    });
    return {
      ...block,
      ports: {
        tip: portAt([0, AutoMovieArchetypeMeasure.product([0.5, nameSign, limbLen]), 0], "support"),
        root: portAt([0, AutoMovieArchetypeMeasure.product([-0.5, nameSign, limbLen]), 0], "base", nameSign === 1 ? Y_TO_POS_X : Y_TO_NEG_X),
      },
      sites: {
        tip: {
          frame: frameAt([0, AutoMovieArchetypeMeasure.product([0.5, nameSign, limbLen]), 0]),
          surface: { type: "point" },
        },
      },
    };
  };

  const parts: Record<string, IAutoMoviePartLeaf | IAutoMoviePartUse> = {
    riser,
    string: nockCarriage,
    upperLimb: limb(1),
    lowerLimb: limb(-1),
  };
  const joins: Record<string, IAutoMoviePartAxis> = {
    string: AutoMovieArchetypePart.slide(
      AutoMovieArchetypePart.ref("riser", "stringTrack"),
      AutoMovieArchetypePart.ref("string", "track"),
      [0, drawTravel],
    ),
    upperLimb: AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("riser", "upperMount"),
      AutoMovieArchetypePart.ref("upperLimb", "root"),
      [0, limbFlex],
      { drive: "follower" },
    ),
    lowerLimb: AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("riser", "lowerMount"),
      AutoMovieArchetypePart.ref("lowerLimb", "root"),
      [0, limbFlex],
      { drive: "follower" },
    ),
  };
  const controls: Record<string, { readonly joint: string }> = {
    string: { joint: "string" },
  };
  const sites: Record<string, IAutoMoviePartRef> = {
    grip: AutoMovieArchetypePart.ref("riser", "grip"),
    rest: AutoMovieArchetypePart.ref("riser", "rest"),
    nock: AutoMovieArchetypePart.ref("string", "nock"),
    upperLimb: AutoMovieArchetypePart.ref("upperLimb", "tip"),
    lowerLimb: AutoMovieArchetypePart.ref("lowerLimb", "tip"),
    ...(isCrossbow
      ? {
          foreEnd: AutoMovieArchetypePart.ref("riser", "foreEnd"),
          butt: AutoMovieArchetypePart.ref("riser", "butt"),
          rail: AutoMovieArchetypePart.ref("riser", "rail"),
          stirrup: AutoMovieArchetypePart.ref("riser", "stirrup"),
        }
      : {}),
    ...(hasCranequin ? { crankGrip: AutoMovieArchetypePart.ref("crankArm", "crankGrip") } : {}),
  };

  if (isCrossbow) {
    parts.triggerLeaf = {
      ...AutoMovieArchetypeBlock.part({
        width: 0.01,
        height: 0.03,
        depth: 0.012,
        matter: {
          material: "steel",
          color: colors.steel,
          weight: childWeight(0.2, triggerFraction, 7850),
        },
      }),
      ports: { track: portAt([0, 0.015, 0], "base") },
      sites: {
        triggerFace: {
          frame: frameAt([0, 0, 0.006], Y_TO_POS_Z),
          surface: { type: "rectangle", width: 0.01, depth: 0.03 },
          material: "steel",
        },
      },
    };
    joins.trigger = AutoMovieArchetypePart.slide(
      AutoMovieArchetypePart.ref("riser", "triggerMount"),
      AutoMovieArchetypePart.ref("triggerLeaf", "track"),
      [0, triggerTravel],
    );
    sites.triggerFace = AutoMovieArchetypePart.ref("triggerLeaf", "triggerFace");
    controls.trigger = { joint: "trigger" };

    if (hasCranequin) {
      parts.crankArm = {
        ...AutoMovieArchetypeBlock.part({
          width: 0.02,
          height: 0.12,
          depth: 0.02,
          matter: {
            material: "steel",
            color: colors.steel,
            weight: childWeight(0.3, crankFraction, 7850),
          },
        }),
        ports: { pivot: portAt([0, -0.06, 0], "base", Y_TO_POS_X) },
        sites: {
          crankGrip: {
            frame: frameAt([0, 0.06, 0]),
            surface: { type: "round", radius: 0.012 },
            material: "steel",
          },
        },
      };
      joins.crank = AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref("riser", "crankMount"),
        AutoMovieArchetypePart.ref("crankArm", "pivot"),
        "endless",
      );
      controls.crank = { joint: "crank" };
    }
  }

  const rig: NonNullable<IAutoMoviePartAssembly["rig"]> = {
    couplings: [
      ...(isCrossbow
        ? [caughtUntil("string", "trigger", scaled(BOW_CROSSBOW.release, triggerTravel), [drawTravel])]
        : []),
      ...(hasCranequin
        ? [pushedBy("string", "crank", drawTravel, AutoMovieArchetypeMeasure.product([360, BOW_CROSSBOW.turns]))]
        : []),
    ],
  };

  const bow = AutoMovieArchetypePart.assemble({
    base: "riser",
    uses: Object.fromEntries(
      Object.entries(parts).map(([name, part]) => [name, "type" in part ? AutoMovieArchetypePart.use(part) : part]),
    ),
    joins,
    ports: { base: AutoMovieArchetypePart.ref("riser", "base") },
    controls,
    sites,
    rig,
    ...(input.totalKg !== undefined ? { totalKg: input.totalKg } : {}),
  });
  const radius: number = kind === "crossbow" ? BOW_CROSSBOW.string : BOW_HAND_SPECS[kind].string;
  const strand = (limbName: string) => ({
    from: { at: AutoMovieArchetypePart.ref(limbName, "tip") },
    to: { at: AutoMovieArchetypePart.ref("string", "track") },
    tension: { leader: "string", follower: limbName },
    material: "cord",
    color: colors.string,
    radius,
  });
  return {
    ...bow,
    lines: { upperString: strand("upperLimb"), lowerString: strand("lowerLimb") },
    bends: (["upperLimb", "lowerLimb"] as const).map((part) => ({
      form: "free",
      part,
      bend: {
        id: `${part}Bend`,
        held: part === "upperLimb" ? "last" : "first",
        about: { x: -1, y: 0, z: 0 },
        turn: limbFlex,
        by: { coordinate: { of: "string" }, full: drawTravel },
        longest: scaled(0.125, limbLen),
        halvings: 3,
      },
    })),
  };
}
