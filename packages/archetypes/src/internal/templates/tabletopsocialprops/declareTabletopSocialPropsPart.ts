import type {
  IAutoMovieArchetypeError,
  IAutoMovieCompilerCollection,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartModel,
  IAutoMoviePartSurface,
  IAutoMoviePartUse,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import { AutoMovieArchetypeSketch } from "../../../primitives/shapes/AutoMovieArchetypeSketch";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeTabletopSocialProps } from "../../../templates/props/AutoMovieArchetypeTabletopSocialProps";
import { fannedCardGroup } from "./fannedCardGroup";
import { layClockReading, type IClockStroke } from "./layClockReading";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Surface = IAutoMovieModelDeclaration.IBind<IAutoMoviePartSurface, string>;

const CLOCK_CASE_KG_PER_M3: number = 268;

function matterOf(
  kind: AutoMovieArchetypeMatter.Kind,
  allocated: boolean,
  color: string,
  density?: number,
) {
  if (allocated) return { ...AutoMovieArchetypeMatter.shared(kind), color };
  if (density !== undefined) return { material: kind, color, weight: { type: "density" as const, kgPerM3: density } };
  return { ...AutoMovieArchetypeMatter.weighed(kind), color };
}

function site(
  xyz: readonly [Measure, Measure, Measure],
  out: readonly [number, number, number],
  along: readonly [number, number, number],
  surface: Surface["surface"],
  material: string,
): Surface {
  return { frame: { type: "facing", xyz, out, along }, surface, material };
}

function rectRing(halfW: Measure, low: Measure, high: Measure) {
  const negW: Measure = AutoMovieArchetypeMeasure.product([-1, halfW]);
  return [{ x: negW, y: low }, { x: halfW, y: low }, { x: halfW, y: high }, { x: negW, y: high }];
}

function cardLeaves(
  width: Measure,
  length: Measure,
  thick: Measure,
  corner: Measure,
  margin: Measure,
  colors: Readonly<{ face: string; back: string }>,
  allocated: boolean,
) {
  const border = AutoMovieArchetypeMeasure.product([2, margin]);
  const plate = (
    across: Measure,
    depth: Measure,
    height: Measure,
    matter: AutoMovieArchetypeBlock.IPart["matter"],
  ): IAutoMoviePartLeaf => {
    const x = AutoMovieArchetypeMeasure.product([0.5, across]);
    const z = AutoMovieArchetypeMeasure.product([0.5, depth]);
    const shortX = AutoMovieArchetypeMeasure.difference(x, corner);
    const shortZ = AutoMovieArchetypeMeasure.difference(z, corner);
    const negative = (value: Measure) => AutoMovieArchetypeMeasure.product([-1, value]);
    const outline: AutoMovieArchetypeSketch.ISection["outline"] = [
      { point: [negative(shortX), negative(z)], corner: true },
      { point: [shortX, negative(z)], corner: true },
      { point: [x, negative(shortZ)], corner: true },
      { point: [x, shortZ], corner: true },
      { point: [shortX, z], corner: true },
      { point: [negative(shortX), z], corner: true },
      { point: [negative(x), shortZ], corner: true },
      { point: [negative(x), negative(shortZ)], corner: true },
    ];
    const half = AutoMovieArchetypeMeasure.product([0.5, height]);
    return AutoMovieArchetypeBlock.part({
      width: across,
      height,
      depth,
      matter,
      drawing: AutoMovieArchetypeSketch.loft([
        AutoMovieArchetypeSketch.section(negative(half), outline),
        AutoMovieArchetypeSketch.section(half, outline),
      ]),
    });
  };
  return {
    stock: plate(width, length, thick, matterOf("paper", allocated, colors.face)),
    back: plate(
      AutoMovieArchetypeMeasure.difference(width, border),
      AutoMovieArchetypeMeasure.difference(length, border),
      AutoMovieArchetypeMeasure.product([0.1, thick]),
      AutoMovieArchetypeMatter.drawn({ material: "paper", color: colors.back }),
    ),
  };
}

function turnedLeaf(
  matter: AutoMovieArchetypeTurned.ISolidInput["matter"],
  stations: readonly AutoMovieArchetypeTurned.IStation[],
): IAutoMoviePartLeaf {
  const [first, second, ...rest] = stations;
  return first !== undefined && second !== undefined
    ? AutoMovieArchetypeTurned.solid({ matter, stations: [first, second, ...rest] })
    : AutoMovieArchetypePart.leaf({
        element: {
          ...matter,
          shape: {
            type: "tube",
            stations: stations.map(({ y, radius, bore }) => ({
              y,
              outer: radius,
              ...(bore !== undefined ? { inner: bore } : {}),
            })),
          },
        },
        ports: {
          base: {
            frame: { type: "turns", xyz: [0, first?.y ?? 0, 0], turns: [] },
            accepts: "both",
          },
        },
      });
}

function matchPart(
  params: AutoMovieArchetypeTabletopSocialProps.IMatchStickPartParams | AutoMovieArchetypeTabletopSocialProps.IMatchboxPartParams,
  ref: typeof AutoMovieArchetypeTabletopSocialProps.REFERENCE.matchStick,
  headProfile: readonly AutoMovieArchetypeTabletopSocialProps.IHeadStation[],
  colors: Readonly<{ stick: string; head: string }>,
  allocated: boolean,
  totalKg?: Measure,
): IAutoMoviePartAssembly {
  const stickLength = params.stickLength ?? ref.stickLength;
  const stickWidth = params.stickWidth ?? ref.stickWidth;
  const headLength = params.headLength ?? ref.headLength;
  const profile = params.head ?? headProfile;
  const radius = AutoMovieArchetypeMeasure.product([0.5, params.headDiameter ?? ref.headDiameter]);
  const halfWidth = AutoMovieArchetypeMeasure.product([0.5, stickWidth]);
  const center = AutoMovieArchetypeMeasure.product([-0.5, headLength]);
  const end = AutoMovieArchetypeMeasure.product([0.5, stickLength]);
  const depth = AutoMovieArchetypeMeasure.difference(stickLength, headLength);
  const stick = AutoMovieArchetypeBlock.part({
    matter: matterOf("wood", allocated, colors.stick),
    width: stickWidth,
    height: stickWidth,
    depth,
  });
  const head = turnedLeaf(
    matterOf("wood", allocated, colors.head),
    profile.map(({ along, out }) => ({
      y: AutoMovieArchetypeMeasure.product([along, headLength]),
      radius: AutoMovieArchetypeMeasure.product([out, radius]),
    })),
  );
  const loose = params.kind === "matchStick";
  const tip = profile.at(-1);
  const rig = AutoMovieArchetypePart.frame({
    floor: { accepts: "both", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
    stickMount: {
      accepts: "support",
      frame: {
        type: "facing",
        xyz: [0, AutoMovieArchetypeMeasure.difference(radius, halfWidth), center],
        out: [0, 1, 0],
        along: [1, 0, 0],
      },
    },
    headMount: {
      accepts: "support",
      frame: {
        type: "facing",
        xyz: [0, radius, AutoMovieArchetypeMeasure.difference(end, headLength)],
        out: [0, 0, 1],
        along: [1, 0, 0],
      },
    },
  }, loose ? {
    grip: site([0, radius, center], [0, 1, 0], [0, 0, 1], { type: "span", length: depth, radius: halfWidth }, "wood"),
    ...(tip === undefined ? {} : {
      head: site([0, radius, end], [0, 0, 1], [1, 0, 0], {
        type: "round",
        radius: AutoMovieArchetypeMeasure.product([tip.out, radius]),
      }, "wood"),
    }),
  } : undefined);
  return AutoMovieArchetypePart.assemble({
    base: "rig",
    ...(totalKg === undefined ? {} : { totalKg }),
    uses: {
      rig: AutoMovieArchetypePart.use(rig),
      stick: AutoMovieArchetypePart.use(stick),
      head: AutoMovieArchetypePart.use(head),
    },
    joins: {
      stick: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "stickMount"), AutoMovieArchetypePart.ref("stick", "base")),
      head: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "headMount"), AutoMovieArchetypePart.ref("head", "base")),
    },
    ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
    ...(loose ? {
      sites: {
        grip: AutoMovieArchetypePart.ref("rig", "grip"),
        ...(tip === undefined ? {} : { head: AutoMovieArchetypePart.ref("rig", "head") }),
      },
    } : {}),
  });
}

/** Declare a card deck, card hand, single card, matchbox, match stick or chess clock on the origin. */
export function declareTabletopSocialPropsPart(
  params: AutoMovieArchetypeTabletopSocialProps.IPartParams,
  reference: typeof AutoMovieArchetypeTabletopSocialProps.REFERENCE,
  defaultColors: typeof AutoMovieArchetypeTabletopSocialProps.COLORS,
  headProfile: readonly AutoMovieArchetypeTabletopSocialProps.IHeadStation[],
  signStock: AutoMovieArchetypeTabletopSocialProps.ISign,
): IAutoMoviePartAssembly {
  const colors = { ...defaultColors, ...params.colors };

  if (params.kind === "singleCard") {
    const ref = reference.singleCard;
    const width: Measure = params.cardWidth ?? ref.cardWidth;
    const length: Measure = params.cardLength ?? ref.cardLength;
    const thick: Measure = params.cardThickness ?? ref.cardThickness;
    const corner: Measure = params.corner ?? ref.corner;
    const inset: Measure = params.fanInset ?? ref.fanInset;
    const authored: boolean =
      params.cardWidth !== undefined ||
      params.cardLength !== undefined ||
      params.cardThickness !== undefined ||
      params.corner !== undefined;
    const allocated: boolean = params.kg !== undefined || !authored;
    const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : ref.mass);
    const halfW: Measure = AutoMovieArchetypeMeasure.product([0.5, width]);
    const halfL: Measure = AutoMovieArchetypeMeasure.product([0.5, length]);
    const halfT: Measure = AutoMovieArchetypeMeasure.product([0.5, thick]);
    const pivotX: Measure = AutoMovieArchetypeMeasure.difference(halfW, inset);
    const pivotZ: Measure = AutoMovieArchetypeMeasure.difference(inset, halfL);
    const flat = { type: "rectangle" as const, width, depth: length };
    const { stock, back } = cardLeaves(width, length, thick, corner, params.margin ?? ref.margin, colors, allocated);
    const card: IAutoMoviePartLeaf = {
      ...stock,
      sites: {
        rest: site([0, AutoMovieArchetypeMeasure.product([-1, halfT]), 0], [0, -1, 0], [1, 0, 0], flat, "paper"),
        top: site([0, halfT, 0], [0, 1, 0], [1, 0, 0], flat, "paper"),
        pivot: site([pivotX, AutoMovieArchetypeMeasure.product([-1, halfT]), pivotZ], [0, -1, 0], [1, 0, 0], { type: "point" }, "paper"),
        pivotTop: site([pivotX, halfT, pivotZ], [0, 1, 0], [1, 0, 0], { type: "point" }, "paper"),
        sides: site([0, 0, 0], [0, 1, 0], [0, 0, 1], { type: "span", length, radius: halfW }, "paper"),
        ends: site([0, 0, 0], [0, 1, 0], [1, 0, 0], { type: "span", length: width, radius: halfL }, "paper"),
        mouth: site([0, 0, halfL], [0, 0, 1], [1, 0, 0], { type: "span", length: AutoMovieArchetypeMeasure.difference(width, AutoMovieArchetypeMeasure.product([2, corner])), radius: halfT }, "paper"),
      },
    };
    const rig = AutoMovieArchetypePart.frame({ floor: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } } });
    return AutoMovieArchetypePart.assemble({
      base: "rig",
      ...(totalKg === undefined ? {} : { totalKg }),
      uses: {
        rig: AutoMovieArchetypePart.use(rig),
        card: AutoMovieArchetypePart.use(card),
        back: AutoMovieArchetypePart.use(back),
      },
      joins: {
        card: AutoMovieArchetypePart.fixed(
          AutoMovieArchetypePart.ref("rig", "floor"),
          AutoMovieArchetypePart.ref("card", "base"),
        ),
        back: AutoMovieArchetypePart.fixed(
          AutoMovieArchetypePart.ref("card", "top"),
          AutoMovieArchetypePart.ref("back", "base"),
        ),
      },
      ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
      sites: {
        rest: AutoMovieArchetypePart.ref("card", "rest"),
        top: AutoMovieArchetypePart.ref("card", "top"),
        pivot: AutoMovieArchetypePart.ref("card", "pivot"),
        pivotTop: AutoMovieArchetypePart.ref("card", "pivotTop"),
        sides: AutoMovieArchetypePart.ref("card", "sides"),
        ends: AutoMovieArchetypePart.ref("card", "ends"),
        mouth: AutoMovieArchetypePart.ref("card", "mouth"),
      },
    });
  }

  if (params.kind === "cardHand") {
    const ref = reference.cardHand;
    const count: number = params.cards ?? ref.cards;
    const width: Measure = params.cardWidth ?? ref.cardWidth;
    const length: Measure = params.cardLength ?? ref.cardLength;
    const thick: Measure = params.cardThickness ?? ref.cardThickness;
    const corner: Measure = params.corner ?? ref.corner;
    const fanInset: Measure = params.fanInset ?? ref.fanInset;
    const fanAngle: Measure = params.fanAngle ?? ref.fanAngle;
    const authored: boolean =
      params.cardWidth !== undefined || params.cardLength !== undefined || params.cardThickness !== undefined || params.cards !== undefined;
    const allocated: boolean = params.kg !== undefined || !authored;
    const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : ref.mass);
    const halfL: Measure = AutoMovieArchetypeMeasure.product([0.5, length]);
    const heldZ: Measure = AutoMovieArchetypeMeasure.difference(fanInset, halfL);
    const edgeW: Measure = AutoMovieArchetypeMeasure.difference(width, AutoMovieArchetypeMeasure.product([2, corner]));
    const totalH: Measure = AutoMovieArchetypeMeasure.product([count, thick]);
    const halfThick: Measure = AutoMovieArchetypeMeasure.product([0.5, thick]);
    const rig = AutoMovieArchetypePart.frame(
      {
        floor: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
        pivotBase: { accepts: "support", frame: { type: "facing", xyz: [0, 0, heldZ], out: [0, 1, 0], along: [1, 0, 0] } },
      },
      {
        pinch: site([0, AutoMovieArchetypeMeasure.product([0.5, totalH]), heldZ], [0, 0, -1], [1, 0, 0], { type: "span", length: edgeW, radius: AutoMovieArchetypeMeasure.product([0.5, totalH]) }, "paper"),
      },
    );
    return AutoMovieArchetypePart.assemble({
      base: "rig",
      ...(totalKg === undefined ? {} : { totalKg }),
      uses: { rig: AutoMovieArchetypePart.use(rig) },
      joins: {},
      groups: [
        fannedCardGroup({
          ...cardLeaves(width, length, thick, corner, params.margin ?? ref.margin, colors, allocated),
          thick,
          pivotX: 0,
          pivotZ: heldZ,
          fanName: "fan",
          fanTurn: AutoMovieArchetypeMeasure.product([0.5, fanAngle]),
          cards: count,
          reason: "A fan needs at least two cards.",
          topSites: {
            mouth: site([0, 0, halfL], [0, 0, 1], [1, 0, 0], { type: "span", length: edgeW, radius: halfThick }, "paper"),
          },
        }),
      ],
      ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
      sites: {
        pinch: AutoMovieArchetypePart.ref("rig", "pinch"),
      },
    });
  }

  if (params.kind === "matchStick") {
    const ref = reference.matchStick;
    const authored =
      params.stickLength !== undefined || params.stickWidth !== undefined ||
      params.headLength !== undefined || params.headDiameter !== undefined || params.head !== undefined;
    const totalKg = params.kg ?? (authored ? undefined : ref.mass);
    return matchPart(params, ref, headProfile, colors, totalKg !== undefined, totalKg);
  }

  if (params.kind === "matchbox") {
    const ref = reference.matchbox;
    const width: Measure = params.width ?? ref.width;
    const height: Measure = params.height ?? ref.height;
    const length: Measure = params.length ?? ref.length;
    const wall: Measure = params.wall ?? ref.wall;
    const play: Measure = params.play ?? ref.play;
    const strikeLen: Measure = params.strikeLength ?? ref.strikeLength;
    const strikeThick: Measure = params.strikeThickness ?? ref.strikeThickness;
    const trayTravel: Measure = params.trayTravel ?? ref.trayTravel;
    const count: number = params.matches ?? ref.matches;
    const authored: boolean =
      params.width !== undefined || params.height !== undefined || params.length !== undefined || params.matches !== undefined;
    const allocated: boolean = params.kg !== undefined || !authored;
    const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : ref.mass);
    const match = count === 0 ? undefined : matchPart(params, ref, headProfile, colors, allocated);
    const halfW: Measure = AutoMovieArchetypeMeasure.product([0.5, width]);
    const boreW: Measure = AutoMovieArchetypeMeasure.difference(halfW, wall);
    const roofH: Measure = AutoMovieArchetypeMeasure.difference(height, wall);
    const outerW: Measure = AutoMovieArchetypeMeasure.difference(boreW, play);
    const innerW: Measure = AutoMovieArchetypeMeasure.difference(outerW, wall);
    const topH: Measure = AutoMovieArchetypeMeasure.difference(roofH, play);
    const floorH: Measure = AutoMovieArchetypeMeasure.product([2, wall]);
    const deepH: Measure = AutoMovieArchetypeMeasure.difference(topH, wall);
    const pushY = AutoMovieArchetypeMeasure.sum([wall, AutoMovieArchetypeMeasure.product([0.5, deepH])]);
    const insideY = match === undefined ? floorH : AutoMovieArchetypeMeasure.sum([floorH, params.headDiameter ?? ref.headDiameter]);
    const betweenL: Measure = AutoMovieArchetypeMeasure.difference(length, AutoMovieArchetypeMeasure.product([2, wall]));
    const stripH: Measure = AutoMovieArchetypeMeasure.difference(height, AutoMovieArchetypeMeasure.product([2, wall]));
    const paper = matterOf("paper", allocated, colors.sleeve);
    const trayMatter = matterOf("paper", allocated, colors.tray);
    const strikeMatter = matterOf("paper", allocated, colors.strike);
    const sleeve: IAutoMoviePartLeaf = {
      ...AutoMovieArchetypePart.leaf({
        element: {
          ...paper,
          shape: { type: "extrusion", outer: rectRing(halfW, 0, height), holes: [rectRing(boreW, wall, roofH)], depth: length },
        },
        ports: { base: { accepts: "both", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 0, 1], along: [1, 0, 0] } } },
      }),
      sites: {
        sleeve: site([0, AutoMovieArchetypeMeasure.product([0.5, height]), 0], [0, 1, 0], [0, 0, 1], { type: "span", length, radius: halfW }, "paper"),
      },
    };
    const tray: IAutoMoviePartLeaf = {
      ...AutoMovieArchetypePart.leaf({
        element: {
          ...trayMatter,
          shape: {
            type: "extrusion",
            outer: [
              { x: AutoMovieArchetypeMeasure.product([-1, outerW]), y: wall },
              { x: outerW, y: wall },
              { x: outerW, y: topH },
              { x: innerW, y: topH },
              { x: innerW, y: floorH },
              { x: AutoMovieArchetypeMeasure.product([-1, innerW]), y: floorH },
              { x: AutoMovieArchetypeMeasure.product([-1, innerW]), y: topH },
              { x: AutoMovieArchetypeMeasure.product([-1, outerW]), y: topH },
            ],
            depth: betweenL,
          },
        },
        ports: { base: { accepts: "both", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 0, 1], along: [1, 0, 0] } } },
      }),
      sites: {
        trayPush: site([0, pushY, AutoMovieArchetypeMeasure.product([-0.5, length])], [0, 0, -1], [1, 0, 0], { type: "rectangle", width: AutoMovieArchetypeMeasure.product([2, outerW]), depth: deepH }, "paper"),
        trayInside: site([0, insideY, 0], [0, 1, 0], [1, 0, 0], { type: "rectangle", width: AutoMovieArchetypeMeasure.product([2, innerW]), depth: betweenL }, "paper"),
      },
    };
    const trayEnd: IAutoMoviePartLeaf = AutoMovieArchetypeBlock.part({
      matter: trayMatter,
      width: AutoMovieArchetypeMeasure.product([2, outerW]),
      height: deepH,
      depth: wall,
    });
    const strikeLeaf: IAutoMoviePartLeaf = {
      ...AutoMovieArchetypeBlock.part({ matter: strikeMatter, width: strikeThick, height: stripH, depth: strikeLen }),
      sites: {
        strikeStrip: site([AutoMovieArchetypeMeasure.product([0.5, strikeThick]), 0, 0], [1, 0, 0], [0, 0, 1], { type: "rectangle", width: strikeLen, depth: stripH }, "paper"),
      },
    };
    const endOffsetZ: Measure = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.difference(length, wall)]);
    const trayRig = AutoMovieArchetypePart.frame({
      base: { accepts: "both", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 0, 1], along: [1, 0, 0] } },
      frontEnd: { accepts: "support", frame: { type: "facing", xyz: [0, wall, endOffsetZ], out: [0, 1, 0], along: [1, 0, 0] } },
      backEnd: { accepts: "support", frame: { type: "facing", xyz: [0, wall, AutoMovieArchetypeMeasure.product([-1, endOffsetZ])], out: [0, 1, 0], along: [1, 0, 0] } },
      ...(match !== undefined
        ? {
            matchesMount: {
              accepts: "support" as const,
              frame: { type: "facing" as const, xyz: [0, floorH, 0] as const, out: [0, 1, 0] as const, along: [1, 0, 0] as const },
            },
          }
        : {}),
    });
    const trayAsm = AutoMovieArchetypePart.assemble({
      base: "trayRig",
      uses: {
        trayRig: AutoMovieArchetypePart.use(trayRig),
        trayBody: AutoMovieArchetypePart.use(tray),
        trayFront: AutoMovieArchetypePart.use(trayEnd),
        trayBack: AutoMovieArchetypePart.use(trayEnd),
        ...(match !== undefined
          ? {
              matches: AutoMovieArchetypePart.use(match, {
                course: {
                  shape: {
                    type: "line",
                    along: "x",
                    align: "center",
                    space: "around",
                    length: AutoMovieArchetypeMeasure.product([2, innerW]),
                  },
                  count,
                  least: 0,
                },
              }),
            }
          : {}),
      },
      joins: {
        trayBody: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("trayRig", "base"), AutoMovieArchetypePart.ref("trayBody", "base")),
        trayFront: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("trayRig", "frontEnd"), AutoMovieArchetypePart.ref("trayFront", "base")),
        trayBack: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("trayRig", "backEnd"), AutoMovieArchetypePart.ref("trayBack", "base")),
        ...(match !== undefined
          ? {
              matches: AutoMovieArchetypePart.fixed(
                AutoMovieArchetypePart.ref("trayRig", "matchesMount"),
                AutoMovieArchetypePart.ref("matches", "base"),
              ),
            }
          : {}),
      },
      ports: { base: AutoMovieArchetypePart.ref("trayRig", "base") },
      sites: {
        trayPush: AutoMovieArchetypePart.ref("trayBody", "trayPush"),
        trayInside: AutoMovieArchetypePart.ref("trayBody", "trayInside"),
      },
    });
    const rig = AutoMovieArchetypePart.frame({
      floor: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
      sleeveMount: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 0, 1], along: [1, 0, 0] } },
      trayMount: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 0, 1], along: [1, 0, 0] } },
      strikeLeft: { accepts: "support", frame: { type: "facing", xyz: [AutoMovieArchetypeMeasure.sum([halfW, AutoMovieArchetypeMeasure.product([0.5, strikeThick])]), wall, 0], out: [0, 1, 0], along: [1, 0, 0] } },
      strikeRight: { accepts: "support", frame: { type: "facing", xyz: [AutoMovieArchetypeMeasure.product([-1, AutoMovieArchetypeMeasure.sum([halfW, AutoMovieArchetypeMeasure.product([0.5, strikeThick])])]), wall, 0], out: [0, 1, 0], along: [1, 0, 0] } },
    });
    const uses: Record<string, IAutoMoviePartUse> = {
      rig: AutoMovieArchetypePart.use(rig),
      sleeve: AutoMovieArchetypePart.use(sleeve),
      tray: AutoMovieArchetypePart.use(trayAsm),
      strikeStrip: AutoMovieArchetypePart.use(strikeLeaf),
      strikeStripFar: AutoMovieArchetypePart.use(strikeLeaf),
    };
    return AutoMovieArchetypePart.assemble({
      base: "rig",
      ...(totalKg === undefined ? {} : { totalKg }),
      uses,
      joins: {
        sleeve: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "sleeveMount"), AutoMovieArchetypePart.ref("sleeve", "base")),
        tray: AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("rig", "trayMount"), AutoMovieArchetypePart.ref("tray", "base"), [0, trayTravel]),
        strikeLeft: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "strikeLeft"), AutoMovieArchetypePart.ref("strikeStrip", "base")),
        strikeRight: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "strikeRight"), AutoMovieArchetypePart.ref("strikeStripFar", "base")),
      },
      ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
      controls: { tray: { joint: "tray" } },
      sites: {
        sleeve: AutoMovieArchetypePart.ref("sleeve", "sleeve"),
        trayPush: AutoMovieArchetypePart.ref("tray", "trayPush"),
        trayInside: AutoMovieArchetypePart.ref("tray", "trayInside"),
        strikeStrip: AutoMovieArchetypePart.ref("strikeStrip", "strikeStrip"),
      },
    });
  }

  if (params.kind === "chessClock") {
    const ref = reference.chessClock;
    const width: Measure = params.width ?? ref.width;
    const height: Measure = params.height ?? ref.height;
    const depth: Measure = params.depth ?? ref.depth;
    const corner: Measure = params.caseCorner ?? ref.caseCorner;
    const displayRise: Measure = params.displayRise ?? ref.displayRise;
    const displayW: Measure = params.displayWidth ?? ref.displayWidth;
    const displayH: Measure = params.displayHeight ?? ref.displayHeight;
    const buttonR: Measure = AutoMovieArchetypeMeasure.product([0.5, params.buttonDiameter ?? ref.buttonDiameter]);
    const buttonRise: Measure = params.buttonRise ?? ref.buttonRise;
    const travel: Measure = params.buttonTravel ?? ref.buttonTravel;
    const authored: boolean =
      params.width !== undefined || params.height !== undefined || params.depth !== undefined;
    const allocated: boolean = params.kg !== undefined || !authored;
    const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : ref.mass);
    const body = AutoMovieArchetypeBlock.part({
      matter: matterOf("plastic", allocated, colors.case, CLOCK_CASE_KG_PER_M3),
      width,
      height,
      depth,
      drawing: AutoMovieArchetypeSketch.padded({
        width,
        height,
        depth,
        along: "z",
        round: AutoMovieArchetypeMeasure.product([0.5, corner]),
        corner,
      }),
    });
    const display = AutoMovieArchetypeBlock.part({
      matter: matterOf("plastic", allocated, colors.display),
      width: displayW,
      height: displayH,
      depth: displayRise,
    });
    const makeKey = (): IAutoMoviePartLeaf => ({
      ...AutoMovieArchetypeTurned.solid({
        matter: matterOf("plastic", allocated, colors.button),
        stations: [
          { y: 0, radius: buttonR },
          { y: buttonRise, radius: buttonR },
        ],
        drawing: AutoMovieArchetypeSketch.revolve(
          ([[0, 0], [1, 0], [1, 0.86], [0.97, 0.96], [0.9, 1], [0, 1]] as const).map(([out, up]) => ({
            x: AutoMovieArchetypeMeasure.product([out, buttonR]),
            y: AutoMovieArchetypeMeasure.product([up, buttonRise]),
          })),
        ),
      }),
      sites: {
        press: site([0, buttonRise, 0], [0, 1, 0], [1, 0, 0], { type: "round", radius: buttonR }, "plastic"),
      },
    });
    const sign = { ...signStock, ...params.sign };
    const frontZ: Measure = AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.5, depth]), AutoMovieArchetypeMeasure.product([0.5, displayRise])]);
    const glassZ: Measure = AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.5, depth]), displayRise]);
    const printThick: Measure = AutoMovieArchetypeMeasure.product([0.1, displayRise]);
    const printCenterZ: Measure = AutoMovieArchetypeMeasure.sum([glassZ, AutoMovieArchetypeMeasure.product([0.5, printThick])]);
    const midY: Measure = AutoMovieArchetypeMeasure.product([0.5, height]);
    const topY: Measure = AutoMovieArchetypeMeasure.sum([height, buttonRise]);
    const rigPorts: Record<string, IAutoMoviePartLeaf.IPort> = {
      floor: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
      leftDisplay: { accepts: "support", frame: { type: "facing", xyz: [AutoMovieArchetypeMeasure.product([0.25, width]), midY, frontZ], out: [0, 1, 0], along: [1, 0, 0] } },
      rightDisplay: { accepts: "support", frame: { type: "facing", xyz: [AutoMovieArchetypeMeasure.product([-0.25, width]), midY, frontZ], out: [0, 1, 0], along: [1, 0, 0] } },
      leftButton: { accepts: "support", frame: { type: "facing", xyz: [AutoMovieArchetypeMeasure.product([0.25, width]), topY, 0], out: [0, -1, 0], along: [1, 0, 0] } },
      rightButton: { accepts: "support", frame: { type: "facing", xyz: [AutoMovieArchetypeMeasure.product([-0.25, width]), topY, 0], out: [0, -1, 0], along: [1, 0, 0] } },
    };
    const strokeUses: Record<string, IAutoMoviePartUse> = {};
    const strokeJoins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
    for (const [side, quarter] of [["left", 0.25], ["right", -0.25]] as const) {
      const sideX: Measure = AutoMovieArchetypeMeasure.product([quarter, width]);
      const layout = layClockReading(params.reading?.[side] ?? "5:00", sign);
      layout.strokes.forEach((stroke: IClockStroke, index: number) => {
        const key: string = `${side}Stroke${index}`;
        const leaf: IAutoMoviePartLeaf = AutoMovieArchetypeBlock.part({
          matter: { material: "plastic", color: colors.digits, weight: { type: "drawing" } },
          width: AutoMovieArchetypeMeasure.product([stroke.width, displayH]),
          height: AutoMovieArchetypeMeasure.product([stroke.height, displayH]),
          depth: printThick,
        });
        rigPorts[key] = {
          accepts: "support",
          frame: {
            type: "facing",
            xyz: [
              AutoMovieArchetypeMeasure.sum([sideX, AutoMovieArchetypeMeasure.product([stroke.x, displayH])]),
              AutoMovieArchetypeMeasure.sum([midY, AutoMovieArchetypeMeasure.product([stroke.y, displayH])]),
              printCenterZ,
            ],
            out: [0, 1, 0],
            along: [1, 0, 0],
          },
        };
        strokeUses[key] = AutoMovieArchetypePart.use(leaf);
        strokeJoins[key] = AutoMovieArchetypePart.fixed(
          AutoMovieArchetypePart.ref("rig", key),
          AutoMovieArchetypePart.ref(key, "base"),
        );
      });
    }
    const rig = AutoMovieArchetypePart.frame(rigPorts);
    return AutoMovieArchetypePart.assemble({
      base: "rig",
      ...(totalKg === undefined ? {} : { totalKg }),
      uses: {
        rig: AutoMovieArchetypePart.use(rig),
        body: AutoMovieArchetypePart.use(body),
        leftDisplay: AutoMovieArchetypePart.use(display),
        rightDisplay: AutoMovieArchetypePart.use(display),
        leftKey: AutoMovieArchetypePart.use(makeKey()),
        rightKey: AutoMovieArchetypePart.use(makeKey()),
        ...strokeUses,
      },
      joins: {
        body: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "floor"), AutoMovieArchetypePart.ref("body", "base")),
        leftDisplay: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "leftDisplay"), AutoMovieArchetypePart.ref("leftDisplay", "base")),
        rightDisplay: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "rightDisplay"), AutoMovieArchetypePart.ref("rightDisplay", "base")),
        leftButton: AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("rig", "leftButton"), AutoMovieArchetypePart.ref("leftKey", "base"), [0, travel]),
        rightButton: AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("rig", "rightButton"), AutoMovieArchetypePart.ref("rightKey", "base"), [0, travel]),
        ...strokeJoins,
      },
      ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
      controls: { leftButton: { joint: "leftButton" }, rightButton: { joint: "rightButton" } },
      sites: {
        leftButton: AutoMovieArchetypePart.ref("leftKey", "press"),
        rightButton: AutoMovieArchetypePart.ref("rightKey", "press"),
      },
    });
  }

  // Default: cardDeck.
  const ref = reference.cardDeck;
  const cards: number = params.cards ?? ref.cards;
  const width: Measure = params.cardWidth ?? ref.cardWidth;
  const length: Measure = params.cardLength ?? ref.cardLength;
  const thick: Measure = params.cardThickness ?? ref.cardThickness;
  const cutTravel: Measure = params.cut ?? ref.cut;
  const fanInset: Measure = params.fanInset ?? ref.fanInset;
  const fanAngle: Measure = params.fanAngle ?? ref.fanAngle;
  const authored: boolean =
    params.cardWidth !== undefined || params.cardLength !== undefined || params.cardThickness !== undefined || params.cards !== undefined;
  const allocated: boolean = params.kg !== undefined || !authored;
  const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : ref.mass);
  const halfW: Measure = AutoMovieArchetypeMeasure.product([0.5, width]);
  const halfL: Measure = AutoMovieArchetypeMeasure.product([0.5, length]);
  const halfThick: Measure = AutoMovieArchetypeMeasure.product([0.5, thick]);
  const lower = AutoMovieArchetypeMeasure.floor(AutoMovieArchetypeMeasure.product([0.5, cards]));
  const lowerCenter = AutoMovieArchetypeMeasure.product([lower, halfThick]);
  const upperCenter = AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.sum([cards, lower]), halfThick]);
  const pivotX: Measure = AutoMovieArchetypeMeasure.difference(halfW, fanInset);
  const pivotZ: Measure = AutoMovieArchetypeMeasure.difference(fanInset, halfL);
  const pivotBase: IAutoMoviePartLeaf.IPort = {
    accepts: "support",
    frame: { type: "facing", xyz: [pivotX, 0, pivotZ], out: [0, 1, 0], along: [1, 0, 0] },
  };
  const cutFrame = AutoMovieArchetypePart.frame(
    {
      in: { accepts: "both", frame: { type: "facing", xyz: [0, 0, 0], out: [-1, 0, 0], along: [0, 1, 0] } },
      pivotBase,
    },
    {
      rightHalf: site([0, upperCenter, 0], [0, 1, 0], [0, 0, 1], { type: "span", length, radius: halfW }, "paper"),
    },
  );
  const rig = AutoMovieArchetypePart.frame(
    {
      floor: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
      pivotBase,
      cutMount: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [-1, 0, 0], along: [0, 1, 0] } },
    },
    {
      leftHalf: site([0, lowerCenter, 0], [0, 1, 0], [0, 0, 1], { type: "span", length, radius: halfW }, "paper"),
    },
  );
  return AutoMovieArchetypePart.assemble({
    base: "rig",
    ...(totalKg === undefined ? {} : { totalKg }),
    uses: {
      rig: AutoMovieArchetypePart.use(rig),
      cutFrame: AutoMovieArchetypePart.use(cutFrame),
    },
    joins: {
      cut: AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("rig", "cutMount"), AutoMovieArchetypePart.ref("cutFrame", "in"), [0, cutTravel]),
    },
    groups: [
      fannedCardGroup({
        ...cardLeaves(width, length, thick, params.corner ?? ref.corner, params.margin ?? ref.margin, colors, allocated),
        thick,
        pivotX,
        pivotZ,
        fanName: "fanPivot",
        fanTurn: fanAngle,
        cards,
        reason: "A cut makes two packets.",
        topSites: {
          topCard: site([0, halfThick, 0], [0, 1, 0], [1, 0, 0], { type: "rectangle", width, depth: length }, "paper"),
        },
      }),
    ],
    ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
    controls: { cut: { joint: "cut" } },
    sites: {
      leftHalf: AutoMovieArchetypePart.ref("rig", "leftHalf"),
      rightHalf: AutoMovieArchetypePart.ref("cutFrame", "rightHalf"),
    },
  });
}

/** Declare a deck whose every card is an independent part model. */
export function declareDeckOfCardsPart(
  collection: IAutoMovieCompilerCollection,
  params: AutoMovieArchetypeTabletopSocialProps.IDeckOfCardsPartParams,
  make: typeof AutoMovieArchetypeTabletopSocialProps.part,
): IAutoMovieResult<readonly IAutoMoviePartModel[], IAutoMovieArchetypeError> {
  const { cards, id = "card", ...card } = params;
  const maximum = 0xffff_ffff;
  let definition: IAutoMoviePartAssembly | undefined;
  const result = collection(cards, 0, maximum, (index) => {
    definition ??= make({ ...card, kind: "singleCard" });
    return AutoMovieArchetypePart.model(`${id}${index}`, AutoMovieArchetypePart.use(definition));
  });
  if (!result.success) {
    return {
      success: false,
      value: [],
      errors: [
        {
          domain: "archetype",
          kind: "parameter",
          severity: "error",
          path: "cards",
          value: cards,
          expected: `An integer from 0 to ${maximum}.`,
          reason: "Each card needs an index in the collection.",
          fix: "Pass a whole number of cards within the collection bounds.",
          archetype: "tabletopSocialProps",
          axis: "cards",
          feasible: { kind: "range", unit: "", minimum: 0, maximum, whole: true },
        },
      ],
    };
  }
  return { success: true, value: result.value };
}
