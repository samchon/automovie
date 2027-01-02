import { HAMMER_REFERENCE } from "./HAMMER_REFERENCE";
import { HAMMER_COLORS } from "./HAMMER_COLORS";
import { HAMMER_UNITS } from "./HAMMER_UNITS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartFixed,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeHammer } from "../../../templates/props/tool/AutoMovieArchetypeHammer";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** A hammer standing on its butt with a handle, striking face and split claw or ball peen. */
export function declareHammerPart(
  params: AutoMovieArchetypeHammer.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeHammer.REFERENCE = HAMMER_REFERENCE;
  const colorsInput: typeof AutoMovieArchetypeHammer.COLORS = HAMMER_COLORS;
  const units: typeof AutoMovieArchetypeHammer.UNITS = HAMMER_UNITS;
  const colors = { ...colorsInput, ...params.colors };
  const peen = params.peen ?? "claw";
  const keys = [
    "headMass",
    "headHeight",
    "headWidth",
    "headSpan",
    "peenLength",
    "neckDiameter",
    "clawGap",
    "clawThickness",
    "clawDrop",
    "gripDiameter",
    "gripLength",
    "length",
  ];
  const same =
    keys.every((key) => (params as Readonly<Record<string, unknown>>)[key] === undefined) &&
    params.handle === undefined &&
    params.peen === undefined;
  const kg = params.kg ?? (same ? reference.mass : undefined);
  const length: M = params.length ?? reference.length;
  const gripDiameter: M = params.gripDiameter ?? reference.gripDiameter;
  const headHeight: M = params.headHeight ?? 0.03;
  const headWidth: M = params.headWidth ?? 0.03;
  const headSpan: M = params.headSpan ?? 0.13;
  const peenLength: M = params.peenLength ?? 0.055;
  const clawGap: M = params.clawGap ?? 0.008;
  const clawThickness: M = params.clawThickness ?? 0.008;
  const clawDrop: M = params.clawDrop ?? 0.025;
  const gripLength: M = params.gripLength ?? 0.12;
  const headMass: M = params.headMass ?? reference.headMass;
  const handleTop = AutoMovieArchetypeMeasure.difference(length, headHeight);
  const radius = AutoMovieArchetypeMeasure.product([0.5, gripDiameter]);
  const allocated = kg !== undefined;
  const matter = (material: string, color: string, density: number, kgPart?: M) => ({
    material,
    color,
    weight: kgPart !== undefined && kg === undefined
      ? { type: "measured" as const, kg: kgPart }
      : allocated ? { type: "allocated" as const } : { type: "density" as const, kgPerM3: density },
  });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const handleLeaf = AutoMovieArchetypeTurned.solid({
    matter: matter("wood", colors.handle, 800),
    stations: [{ y: 0, radius }, { y: handleTop, radius }],
  });
  const headLeaf = AutoMovieArchetypePart.leaf({
    element: {
      ...matter("steel", colors.head, 7850, headMass),
      shape: { type: "box", width: headWidth, height: headHeight, depth: headSpan },
    },
    ports: { base: { frame: identity, accepts: "both" } },
  });
  const headY = AutoMovieArchetypeMeasure.sum([
    handleTop,
    AutoMovieArchetypeMeasure.product([0.5, headHeight]),
  ]);
  const suppliedHandle = params.handle !== undefined;
  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
    handleMount: { frame: identity, accepts: "support" },
    headMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, headY, 0], []), accepts: "support" },
  };
  const uses: Record<string, IAutoMoviePartUse> = {
    handle: params.handle === undefined ? AutoMovieArchetypePart.use(handleLeaf) : useOfHandle(params.handle),
    head: AutoMovieArchetypePart.use(headLeaf),
  };
  const joins: Record<string, IAutoMoviePartFixed> = {
    handle: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("root", "handleMount"),
      AutoMovieArchetypePart.ref("handle", "base"),
    ),
    head: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("root", "headMount"),
      AutoMovieArchetypePart.ref("head", "base"),
    ),
  };
  const rearZ = AutoMovieArchetypeMeasure.product([-0.5, headSpan]);
  if (peen === "ball") {
    const ballRadius = AutoMovieArchetypeMeasure.product([0.5, headWidth]);
    const ballLeaf = AutoMovieArchetypeTurned.ball({
      matter: matter("steel", colors.head, 7850),
      radius: ballRadius,
      by: "middle",
    });
    ports.peenMount = {
      frame: AutoMovieArchetypeLocalFrame.turns([0, headY, AutoMovieArchetypeMeasure.difference(rearZ, ballRadius)], []),
      accepts: "support",
    };
    uses.peen = AutoMovieArchetypePart.use(ballLeaf);
    joins.peen = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("root", "peenMount"),
      AutoMovieArchetypePart.ref("peen", "base"),
    );
  } else if (peen === "claw") {
    const prongWidth = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.difference(headWidth, clawGap)]);
    const prongOffset = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([clawGap, prongWidth])]);
    const prongLeaf = AutoMovieArchetypePart.leaf({
      element: {
        ...matter("steel", colors.head, 7850),
        shape: { type: "box", width: prongWidth, height: clawThickness, depth: peenLength },
      },
      ports: { base: { frame: identity, accepts: "both" } },
    });
    for (const [key, sign] of [["left", -1], ["right", 1]] as const) {
      ports[`claw${key}Mount`] = {
        frame: AutoMovieArchetypeLocalFrame.turns(
          [
            AutoMovieArchetypeMeasure.product([sign, prongOffset]),
            AutoMovieArchetypeMeasure.difference(headY, AutoMovieArchetypeMeasure.product([0.25, clawDrop])),
            AutoMovieArchetypeMeasure.difference(rearZ, AutoMovieArchetypeMeasure.product([0.5, peenLength])),
          ],
          [{ axis: "x", degrees: 20 }],
        ),
        accepts: "support",
      };
      uses[`claw${key}`] = AutoMovieArchetypePart.use(prongLeaf);
      joins[`claw${key}`] = AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("root", `claw${key}Mount`),
        AutoMovieArchetypePart.ref(`claw${key}`, "base"),
      );
    }
  }
  const rootSites: Record<string, AutoMovieArchetypeContact.Site> = {
    face: AutoMovieArchetypeContact.face({
      frame: AutoMovieArchetypeLocalFrame.facing(
        [0, headY, AutoMovieArchetypeMeasure.product([0.5, headSpan])],
        [0, 0, 1],
        [1, 0, 0],
      ),
      width: headWidth,
      depth: headHeight,
    }),
    ...(suppliedHandle
      ? {}
      : {
          grip: AutoMovieArchetypeContact.grip({
            frame: AutoMovieArchetypeLocalFrame.facing([0, gripLength, 0], [0, 0, -1], [0, 1, 0]),
            length: gripLength,
            radius,
          }),
        }),
  };
  const root = AutoMovieArchetypePart.frame(ports, rootSites);
  uses.root = AutoMovieArchetypePart.use(root);
  const fixed: Partial<Record<"length" | "headWidth" | "headHeight" | "headSpan" | "gripDiameter", number>> = {};
  if (typeof length === "number") fixed.length = length;
  if (typeof headWidth === "number") fixed.headWidth = headWidth;
  if (typeof headHeight === "number") fixed.headHeight = headHeight;
  if (typeof headSpan === "number") fixed.headSpan = headSpan;
  if (typeof gripDiameter === "number") fixed.gripDiameter = gripDiameter;
  return AutoMovieArchetypePart.assemble({
    base: "root",
    uses,
    joins,
    ports: { base: AutoMovieArchetypePart.ref("root", "base") },
    sites: {
      face: AutoMovieArchetypePart.ref("root", "face"),
      grip: suppliedHandle
        ? AutoMovieArchetypePart.ref("handle", "grip")
        : AutoMovieArchetypePart.ref("root", "grip"),
    },
    ...(kg === undefined ? {} : { totalKg: kg }),
    draw: AutoMovieArchetypeDraw.draw({
      family: "hammer",
      units,
      fixed,
      choices: { peen: { value: peen, options: { claw: {}, ball: {}, plain: {} } } },
      limits: {
        length: AutoMovieArchetypeDraw.limitPositive<never>("m", "Hammer length must be positive."),
        headWidth: AutoMovieArchetypeDraw.limitPositive<never>("m", "Head width must be positive."),
      },
    }),
  });
}

function useOfHandle(part: IAutoMoviePart | IAutoMoviePartUse): IAutoMoviePartUse {
  const demand = { mount: "base", sites: { grip: { surface: "point" as const } } };
  if (!("part" in part)) return AutoMovieArchetypePart.use(part, { slot: { demand } });
  const { part: inner, ...rest } = part;
  return AutoMovieArchetypePart.use(inner, { ...rest, slot: AutoMovieArchetypePart.slot(rest.slot, demand) });
}
