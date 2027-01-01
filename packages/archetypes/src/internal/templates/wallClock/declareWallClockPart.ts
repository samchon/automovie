import { WALL_CLOCK_REFERENCE } from "./WALL_CLOCK_REFERENCE";
import { WALL_CLOCK_COLORS } from "./WALL_CLOCK_COLORS";
import { WALL_CLOCK_UNITS } from "./WALL_CLOCK_UNITS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
} from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeWallClock } from "../../../templates/props/household/AutoMovieArchetypeWallClock";

type M = IAutoMovieModelDeclaration.IExpression<string>;
type Matter = {
  readonly material: string;
  readonly color: string;
  readonly weight:
    | { readonly type: "allocated" }
    | { readonly type: "density"; readonly kgPerM3: number }
    | { readonly type: "drawing" };
};
type Hand = "hour" | "minute" | "second";

const SHARES = {
  dialHeight: 0.6,
  markLength: 0.06,
  markWidth: 0.015,
  hourWidth: 0.03,
  minuteWidth: 0.02,
  secondWidth: 0.006,
  arborDiameter: 0.04,
} as const;
const HANDS = [
  { hand: "hour", turns: 720 },
  { hand: "minute", turns: 60 },
  { hand: "second", turns: 1 },
] as const satisfies readonly { readonly hand: Hand; readonly turns: number }[];

/** A round clock with its back on the wall, whose second hand drives the other two. */
export function declareWallClockPart(
  params: AutoMovieArchetypeWallClock.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeWallClock.REFERENCE = WALL_CLOCK_REFERENCE;
  const colorsInput: typeof AutoMovieArchetypeWallClock.COLORS = WALL_CLOCK_COLORS;
  const units: typeof AutoMovieArchetypeWallClock.UNITS = WALL_CLOCK_UNITS;
  const baseKeys = [
    "diameter", "depth", "rim", "hourLength", "minuteLength", "secondLength", "handThickness",
  ];
  const changeKeys = [
    "dialHeight", "arborDiameter", "handGap", "hourWidth", "minuteWidth", "secondWidth",
  ];
  const same = [...baseKeys, ...changeKeys].every((key) =>
    (params as Readonly<Record<string, unknown>>)[key] === undefined,
  );
  const kg = params.kg ?? (same ? reference.mass : undefined);
  const colors = { ...colorsInput, ...params.colors };
  const get = <Key extends keyof typeof reference>(key: Key): M =>
    ((params as Readonly<Record<string, unknown>>)[key] as M | undefined) ?? (reference[key] as M);
  const diameter = get("diameter");
  const depth = get("depth");
  const rim = get("rim");
  const handThickness = get("handThickness");
  const share = (name: Exclude<keyof typeof SHARES, "dialHeight">): M =>
    ((params as Readonly<Record<string, unknown>>)[name] as M | undefined) ??
    AutoMovieArchetypeMeasure.product([SHARES[name], diameter]);
  const half = (value: M): M => AutoMovieArchetypeMeasure.product([0.5, value]);
  const radius = half(diameter);
  const inner = AutoMovieArchetypeMeasure.difference(radius, rim);
  const dialHeight: M = (params.dialHeight as M | undefined) ??
    AutoMovieArchetypeMeasure.product([SHARES.dialHeight, depth]);
  const gap: M = (params.handGap as M | undefined) ?? handThickness;
  const layer = AutoMovieArchetypeMeasure.sum([gap, handThickness]);
  const material = (name: string, color: string, density: number): Matter => ({
    material: name,
    color,
    weight: kg === undefined
      ? { type: "density", kgPerM3: density }
      : { type: "allocated" },
  });
  const plastic = material("plastic", colors.case, 1050);
  const steel = material("steel", colors.arbor, 7850);
  const aluminium = material("aluminium", colors.hour, 2700);
  const drawing = (color: string): Matter => ({ material: "plastic", color, weight: { type: "drawing" } });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const alongZ = (z: M): ReturnType<typeof AutoMovieArchetypeLocalFrame.turns> =>
    AutoMovieArchetypeLocalFrame.turns([0, 0, z], [{ axis: "x", degrees: 90 }]);
  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
  };
  const uses: Record<string, ReturnType<typeof AutoMovieArchetypePart.use>> = {};
  const joins: Record<string, ReturnType<typeof AutoMovieArchetypePart.fixed> | ReturnType<typeof AutoMovieArchetypePart.hinge>> = {};
  const attach = (name: string, leaf: IAutoMoviePartLeaf, mount: ReturnType<typeof AutoMovieArchetypeLocalFrame.turns>): void => {
    ports[`${name}Mount`] = { frame: mount, accepts: "support" };
    uses[name] = AutoMovieArchetypePart.use(leaf);
    joins[name] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("root", `${name}Mount`),
      AutoMovieArchetypePart.ref(name, "base"),
    );
  };
  const caseLeaf = AutoMovieArchetypeTurned.solid({
    matter: plastic,
    stations: [
      { y: 0, radius, bore: inner },
      { y: depth, radius, bore: inner },
    ],
  });
  attach("case", caseLeaf, alongZ(0));
  const dialLeaf = AutoMovieArchetypeTurned.solid({
    matter: material("plastic", colors.dial, 200),
    stations: [
      { y: 0, radius: inner },
      { y: dialHeight, radius: inner },
    ],
  });
  attach("dial", dialLeaf, alongZ(0));
  const markLength = share("markLength");
  const markWidth = share("markWidth");
  const markAt = AutoMovieArchetypeMeasure.difference(inner, half(markLength));
  const markZ = AutoMovieArchetypeMeasure.sum([dialHeight, half(handThickness)]);
  const markMatter = drawing(colors.marks);
  for (let hour = 0; hour < 12; ++hour) {
    const angle = -30 * hour;
    const turn = AutoMovieArchetypeLocalFrame.turns(
      [
        AutoMovieArchetypeMeasure.product([markAt, AutoMovieArchetypeMeasure.sin(-angle)]),
        AutoMovieArchetypeMeasure.product([markAt, AutoMovieArchetypeMeasure.cos(-angle)]),
        markZ,
      ],
      [{ axis: "z", degrees: angle }],
    );
    const markLeaf = AutoMovieArchetypePart.leaf({
      element: {
        ...markMatter,
        shape: { type: "box", width: markWidth, height: markLength, depth: handThickness },
      },
      ports: { base: { frame: identity, accepts: "both" } },
    });
    attach(`mark${hour}`, markLeaf, turn);
  }
  const arborRadius = half(share("arborDiameter"));
  const arborLeaf = AutoMovieArchetypeTurned.solid({
    matter: steel,
    stations: [
      { y: 0, radius: arborRadius },
      { y: AutoMovieArchetypeMeasure.product([3, layer]), radius: arborRadius },
    ],
  });
  attach("arbor", arborLeaf, alongZ(dialHeight));
  const couplings: ReturnType<typeof AutoMovieArchetypeCoupling.follow>[] = [];
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  for (const [index, { hand, turns }] of HANDS.entries()) {
    const long = get(`${hand}Length` as keyof typeof reference);
    const width = share(`${hand}Width` as "hourWidth" | "minuteWidth" | "secondWidth");
    const face = AutoMovieArchetypeMeasure.sum([
      dialHeight,
      AutoMovieArchetypeMeasure.product([index + 1, layer]),
    ]);
    const port = `${hand}Mount`;
    ports[port] = {
      frame: AutoMovieArchetypeLocalFrame.turns([0, 0, face], [{ axis: "x", degrees: -90 }]),
      accepts: "support",
    };
    const handLeaf = AutoMovieArchetypePart.leaf({
      element: {
        ...aluminium,
        color: colors[hand],
        shape: { type: "box", width, height: handThickness, depth: long },
      },
      ports: {
        base: {
          frame: AutoMovieArchetypeLocalFrame.turns([0, 0, AutoMovieArchetypeMeasure.product([-0.5, long])], []),
          accepts: "both",
        },
      },
    });
    uses[`${hand}Hand`] = AutoMovieArchetypePart.use(handLeaf);
    joins[`${hand}Hand`] = AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("root", port),
      AutoMovieArchetypePart.ref(`${hand}Hand`, "base"),
      "endless",
      turns > 1 ? { drive: "follower" } : {},
    );
    controls[`${hand}Hand`] = { joint: `${hand}Hand` };
    if (turns > 1) {
      couplings.push(AutoMovieArchetypeCoupling.follow({
        id: `${hand}Gear`,
        leader: "secondHand",
        follower: `${hand}Hand`,
      }, AutoMovieArchetypeMeasure.ratio(1, turns)));
    }
  }
  const wall = AutoMovieArchetypeContact.round({
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, -1], [1, 0, 0]),
    radius,
  });
  const root = AutoMovieArchetypePart.frame(ports, { wall });
  uses.root = AutoMovieArchetypePart.use(root);
  return AutoMovieArchetypePart.assemble({
    base: "root",
    uses,
    joins,
    controls,
    ports: { base: AutoMovieArchetypePart.ref("root", "base") },
    sites: { wall: AutoMovieArchetypePart.ref("root", "wall") },
    rig: { couplings },
    ...(kg === undefined ? {} : { totalKg: kg }),
    draw: { family: "wallClock", units },
  });
}
