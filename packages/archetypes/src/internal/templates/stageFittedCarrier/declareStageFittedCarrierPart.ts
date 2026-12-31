import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
  IAutoMoviePartAssembly,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeStageFittedCarrier } from "../../../templates/props/AutoMovieArchetypeStageFittedCarrier";

type M = IAutoMovieModelDeclaration.IExpression<string>;
type Dimension = AutoMovieArchetypeStageFittedCarrier.Dimension;

const UNITS: Readonly<Record<Dimension, "m" | "kg">> = {
  mass: "kg",
  display: "m",
  gripLength: "m",
  guardThickness: "m",
  bladeWidth: "m",
  bladeThickness: "m",
  length: "m",
  opening: "m",
  openingDepth: "m",
  wall: "m",
  gap: "m",
};

const SHARES = {
  gripLength: 0.24,
  guardThickness: 0.03,
  bladeWidth: 0.058,
  bladeThickness: 0.03,
} as const;

const CONSTRAINTS: readonly IAutoMovieModelConstraint<Dimension>[] = [
  AutoMovieArchetypeDraw.constraint<Dimension>({
    terms: {
      display: 1,
      gap: 1,
      gripLength: -1,
      guardThickness: -1,
      length: -1,
      wall: 1,
    },
    minimum: 0,
    reason: "The seated sword's guard stays above the mouth.",
  }),
  AutoMovieArchetypeDraw.constraint<Dimension>({
    terms: { opening: 1, bladeWidth: -1 },
    minimum: 0,
    reason: "The blade goes into the channel.",
  }),
  AutoMovieArchetypeDraw.constraint<Dimension>({
    terms: { openingDepth: 1, bladeThickness: -1 },
    minimum: 0,
    reason: "The blade goes into the channel.",
  }),
];

const half = <D extends string>(value: IAutoMovieModelDeclaration.IExpression<D>): IAutoMovieModelDeclaration.IExpression<D> =>
  AutoMovieArchetypeMeasure.product([0.5, value]);
const twice = <D extends string>(value: IAutoMovieModelDeclaration.IExpression<D>): IAutoMovieModelDeclaration.IExpression<D> =>
  AutoMovieArchetypeMeasure.product([2, value]);
const add = <D extends string>(
  a: IAutoMovieModelDeclaration.IExpression<D>,
  b: IAutoMovieModelDeclaration.IExpression<D>,
): IAutoMovieModelDeclaration.IExpression<D> => AutoMovieArchetypeMeasure.sum([a, b]);
const diff = <D extends string>(
  from: IAutoMovieModelDeclaration.IExpression<D>,
  away: IAutoMovieModelDeclaration.IExpression<D>,
): IAutoMovieModelDeclaration.IExpression<D> => AutoMovieArchetypeMeasure.difference(from, away);
const mul = <D extends string>(
  a: IAutoMovieModelDeclaration.IExpression<D>,
  b: IAutoMovieModelDeclaration.IExpression<D>,
): IAutoMovieModelDeclaration.IExpression<D> => AutoMovieArchetypeMeasure.product([a, b]);

const foamMatter = (color: string, shared: boolean): AutoMovieArchetypeMatter.ManyMatter => ({
  ...(shared ? AutoMovieArchetypeMatter.shared("foam") : AutoMovieArchetypeMatter.weighed("foam")),
  color,
});

/**
 * Pure two-layer fitted carrier for a padded two-handed sword, standing on its
 * closed base along `+Y` with `mouth`, `seated`, `opening` and `belt` sites.
 */
export function declareStageFittedCarrierPart(
  params: AutoMovieArchetypeStageFittedCarrier.IPartParams,
  reference: Readonly<Partial<Record<Dimension, number>>>,
  defaultColors: AutoMovieArchetypeStageFittedCarrier.Colors,
): IAutoMoviePartAssembly {
  const colors = { ...defaultColors, ...params.colors };
  const statedMass: M | undefined = params.kg ?? params.mass;
  const overridesShape =
    params.gripLength !== undefined ||
    params.guardThickness !== undefined ||
    params.bladeWidth !== undefined ||
    params.bladeThickness !== undefined ||
    params.length !== undefined ||
    params.opening !== undefined ||
    params.openingDepth !== undefined ||
    (params.display !== undefined && params.display !== reference.display) ||
    (params.wall !== undefined && params.wall !== reference.wall) ||
    (params.gap !== undefined && params.gap !== reference.gap);
  const totalKg: M | undefined = statedMass ?? (overridesShape ? undefined : reference.mass);
  const useShared = totalKg !== undefined;

  const display: M = params.display ?? reference.display!;
  const wall: M = params.wall ?? reference.wall!;
  const gap: M = params.gap ?? reference.gap!;
  const gripLength: M = params.gripLength ?? mul(SHARES.gripLength, display);
  const guardThickness: M = params.guardThickness ?? mul(SHARES.guardThickness, display);
  const bladeWidth: M = params.bladeWidth ?? mul(SHARES.bladeWidth, display);
  const bladeThickness: M = params.bladeThickness ?? mul(SHARES.bladeThickness, display);
  const length: M = params.length ?? add(wall, diff(display, add(gripLength, guardThickness)));
  const opening: M = params.opening ?? add(bladeWidth, twice(gap));
  const openingDepth: M = params.openingDepth ?? add(bladeThickness, twice(gap));

  const outerX: M = add(openingDepth, twice(wall));
  const outerZ: M = add(opening, twice(wall));
  const channel: M = diff(length, wall);
  const sideX: M = half(add(openingDepth, wall));
  const endZ: M = half(add(opening, wall));
  const eased = AutoMovieArchetypeFinish.eased({ edge: 0.002 });

  const makeBox = (width: M, height: M, depth: M, color: string): IAutoMoviePartLeaf =>
    AutoMovieArchetypeBlock.part({
      width,
      height,
      depth,
      by: "bottom",
      matter: foamMatter(color, useShared),
      drawing: eased,
    });

  const baseLeaf = makeBox(outerX, wall, outerZ, colors.base);
  const leftWallLeaf = makeBox(wall, channel, outerZ, colors.sides);
  const rightWallLeaf = makeBox(wall, channel, outerZ, colors.sides);
  const frontWallLeaf = makeBox(openingDepth, channel, wall, colors.ends);
  const rearWallLeaf = makeBox(openingDepth, channel, wall, colors.ends);

  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const root = AutoMovieArchetypePart.frame(
    {
      base: AutoMovieArchetypeLocalFrame.port(identity, "both"),
      baseAt: AutoMovieArchetypeLocalFrame.port(identity, "support"),
      leftAt: AutoMovieArchetypeLocalFrame.port(
        AutoMovieArchetypeLocalFrame.turns([sideX, wall, 0], []),
        "support",
      ),
      rightAt: AutoMovieArchetypeLocalFrame.port(
        AutoMovieArchetypeLocalFrame.turns([mul(-1, sideX), wall, 0], []),
        "support",
      ),
      frontAt: AutoMovieArchetypeLocalFrame.port(
        AutoMovieArchetypeLocalFrame.turns([0, wall, endZ], []),
        "support",
      ),
      rearAt: AutoMovieArchetypeLocalFrame.port(
        AutoMovieArchetypeLocalFrame.turns([0, wall, mul(-1, endZ)], []),
        "support",
      ),
    },
    {
      mouth: AutoMovieArchetypeContact.pad({
        frame: AutoMovieArchetypeLocalFrame.turns([0, length, 0], []),
        width: openingDepth,
        depth: opening,
      }),
      seated: AutoMovieArchetypeContact.point({
        frame: AutoMovieArchetypeLocalFrame.turns(
          [0, add(wall, add(display, gap)), 0],
          [{ axis: "x", degrees: 180 }],
        ),
      }),
      opening: AutoMovieArchetypeContact.point({
        frame: AutoMovieArchetypeLocalFrame.turns(
          [0, add(length, add(display, gap)), 0],
          [{ axis: "x", degrees: 180 }],
        ),
      }),
      belt: AutoMovieArchetypeContact.point({
        frame: AutoMovieArchetypeLocalFrame.facing(
          [mul(-0.5, outerX), diff(length, half(outerZ)), 0],
          [-1, 0, 0],
          [0, 0, 1],
        ),
      }),
    },
  );

  // Expose wallMidY via the wall leaves mounted at y = wall.

  const uses: Record<string, IAutoMoviePartUse> = {
    root: AutoMovieArchetypePart.use(root),
    base: AutoMovieArchetypePart.use(baseLeaf),
    "left-wall": AutoMovieArchetypePart.use(leftWallLeaf),
    "right-wall": AutoMovieArchetypePart.use(rightWallLeaf),
    "front-wall": AutoMovieArchetypePart.use(frontWallLeaf),
    "rear-wall": AutoMovieArchetypePart.use(rearWallLeaf),
  };

  const joins: Record<string, IAutoMoviePartFixed> = {
    base: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("root", "baseAt"),
      AutoMovieArchetypePart.ref("base", "base"),
    ),
    "left-wall": AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("root", "leftAt"),
      AutoMovieArchetypePart.ref("left-wall", "base"),
    ),
    "right-wall": AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("root", "rightAt"),
      AutoMovieArchetypePart.ref("right-wall", "base"),
    ),
    "front-wall": AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("root", "frontAt"),
      AutoMovieArchetypePart.ref("front-wall", "base"),
    ),
    "rear-wall": AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("root", "rearAt"),
      AutoMovieArchetypePart.ref("rear-wall", "base"),
    ),
  };

  const dim = AutoMovieArchetypeMeasure.quantity<Dimension>;
  const limits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {
    display: AutoMovieArchetypeDraw.limitPositive<Dimension>("m", "Length of the padded sword it holds."),
    mass: AutoMovieArchetypeDraw.limitPositive<Dimension>("kg", "Weigh the empty carrier."),
    gripLength: AutoMovieArchetypeDraw.limitPositive<Dimension>("m", "The carrier has a gripLength."),
    guardThickness: AutoMovieArchetypeDraw.limitPositive<Dimension>("m", "The carrier has a guardThickness."),
    bladeWidth: AutoMovieArchetypeDraw.limitPositive<Dimension>("m", "The carrier has a bladeWidth."),
    bladeThickness: AutoMovieArchetypeDraw.limitPositive<Dimension>("m", "The carrier has a bladeThickness."),
    length: AutoMovieArchetypeDraw.limitPositive<Dimension>("m", "The carrier has a length."),
    opening: AutoMovieArchetypeDraw.limitPositive<Dimension>("m", "The carrier has a opening."),
    openingDepth: AutoMovieArchetypeDraw.limitPositive<Dimension>("m", "The carrier has a openingDepth."),
    wall: AutoMovieArchetypeDraw.limitPositive<Dimension>("m", "The carrier has a wall."),
    gap: AutoMovieArchetypeDraw.limitPositive<Dimension>("m", "The carrier has a gap."),
  };

  const fixed: Partial<Record<Dimension, number>> = {};
  if (typeof params.display === "number") fixed.display = params.display;
  if (typeof params.gripLength === "number") fixed.gripLength = params.gripLength;
  if (typeof params.guardThickness === "number") fixed.guardThickness = params.guardThickness;
  if (typeof params.bladeWidth === "number") fixed.bladeWidth = params.bladeWidth;
  if (typeof params.bladeThickness === "number") fixed.bladeThickness = params.bladeThickness;
  if (typeof params.length === "number") fixed.length = params.length;
  if (typeof params.opening === "number") fixed.opening = params.opening;
  if (typeof params.openingDepth === "number") fixed.openingDepth = params.openingDepth;
  if (typeof params.wall === "number") fixed.wall = params.wall;
  if (typeof params.gap === "number") fixed.gap = params.gap;
  if (typeof statedMass === "number") fixed.mass = statedMass;

  const draw = AutoMovieArchetypeDraw.draw<Dimension>({
    family: "stageFittedCarrier",
    units: UNITS,
    fixed,
    limits,
    laws: {
      gripLength: { operator: "*", left: SHARES.gripLength, right: dim("display") },
      guardThickness: { operator: "*", left: SHARES.guardThickness, right: dim("display") },
      bladeWidth: { operator: "*", left: SHARES.bladeWidth, right: dim("display") },
      bladeThickness: { operator: "*", left: SHARES.bladeThickness, right: dim("display") },
      length: {
        operator: "+",
        left: dim("wall"),
        right: {
          operator: "-",
          left: dim("display"),
          right: { operator: "+", left: dim("gripLength"), right: dim("guardThickness") },
        },
      },
      opening: {
        operator: "+",
        left: dim("bladeWidth"),
        right: { operator: "*", left: 2, right: dim("gap") },
      },
      openingDepth: {
        operator: "+",
        left: dim("bladeThickness"),
        right: { operator: "*", left: 2, right: dim("gap") },
      },
    },
    constraints: CONSTRAINTS,
  });

  return AutoMovieArchetypePart.assemble({
    base: "root",
    uses,
    joins,
    ports: {
      base: AutoMovieArchetypePart.ref("root", "base"),
    },
    sites: {
      belt: AutoMovieArchetypePart.ref("root", "belt"),
      mouth: AutoMovieArchetypePart.ref("root", "mouth"),
      opening: AutoMovieArchetypePart.ref("root", "opening"),
      seated: AutoMovieArchetypePart.ref("root", "seated"),
    },
    ...(totalKg === undefined ? {} : { totalKg }),
    ground: AutoMovieArchetypePart.ground({ stands: true }),
    draw,
  });
}
