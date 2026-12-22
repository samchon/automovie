import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;

/** A point of a loft section, each coordinate an authored measurement. */
type Point<D extends string> = Readonly<{ x: Bind<D>; y: Bind<D>; z: Bind<D> }>;

/** Add two authored measurements of the same unit. */
export function add<D extends string>(left: Bind<D>, right: Bind<D>): Bind<D> {
  return { operator: "+", left, right };
}

/** Subtract one authored measurement from another of the same unit. */
export function sub<D extends string>(left: Bind<D>, right: Bind<D>): Bind<D> {
  return { operator: "-", left, right };
}

/** Scale an authored measurement by an authored dimensionless factor. */
export function mul<D extends string>(left: number, right: Bind<D>): Bind<D> {
  return { operator: "*", left, right };
}

/** A required authored measurement above zero, in metres or kilograms. */
export function authoredLimit<D extends string>(
  unit: "m" | "kg",
): IAutoMovieModelLimit<D> {
  return {
    required: true,
    unit,
    minimum: 0,
    maximum: null,
    open: "minimum",
    source: "An authored measurement of the object, above zero.",
  };
}

/**
 * A rectangle in X and Z at one height Y, centred on the vertical axis, with
 * its corners cut by a share of the width. The depth must exceed 0.28 widths.
 */
export function chamferedXZ<D extends string>(
  width: Bind<D>,
  depth: Bind<D>,
  y: Bind<D>,
): readonly Point<D>[] {
  const halfWidth = mul(0.5, width);
  const halfDepth = mul(0.5, depth);
  const chamfer = mul(0.14, width);
  const across = sub(halfWidth, chamfer);
  const along = sub(halfDepth, chamfer);
  return [
    { x: mul(-1, halfWidth), y, z: mul(-1, along) },
    { x: mul(-1, across), y, z: mul(-1, halfDepth) },
    { x: across, y, z: mul(-1, halfDepth) },
    { x: halfWidth, y, z: mul(-1, along) },
    { x: halfWidth, y, z: along },
    { x: across, y, z: halfDepth },
    { x: mul(-1, across), y, z: halfDepth },
    { x: mul(-1, halfWidth), y, z: along },
  ];
}

/**
 * A rectangle in X and Y at one Z, between two heights and centred on one x,
 * with its corners cut by a share of the height. The width must exceed 0.48
 * heights.
 */
export function chamferedXY<D extends string>(
  centerX: Bind<D>,
  width: Bind<D>,
  bottom: Bind<D>,
  height: Bind<D>,
  z: Bind<D>,
): readonly Point<D>[] {
  const halfWidth = mul(0.5, width);
  const chamfer = mul(0.24, height);
  const left = sub(centerX, halfWidth);
  const right = add(centerX, halfWidth);
  const top = add(bottom, height);
  const low = add(bottom, chamfer);
  const high = sub(top, chamfer);
  const innerLeft = add(left, chamfer);
  const innerRight = sub(right, chamfer);
  return [
    { x: left, y: low, z },
    { x: innerLeft, y: bottom, z },
    { x: innerRight, y: bottom, z },
    { x: right, y: low, z },
    { x: right, y: high, z },
    { x: innerRight, y: top, z },
    { x: innerLeft, y: top, z },
    { x: left, y: high, z },
  ];
}
