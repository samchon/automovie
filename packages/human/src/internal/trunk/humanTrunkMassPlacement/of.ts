import { AutoMovieEngineIllinois, AutoMovieEngineLoftSectionNative, AutoMovieEngineLoftViewRead, AutoMovieEngineLoftViewSource } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanTrunkMassPlacement, IAutoMovieResult, IAutoMovieResultFailure, IAutoMovieViewPart } from "@automovie/interface";

export function of(
  part: IAutoMovieViewPart,
  target: AutoMovieVector3Tuple,
  facing: 1 | -1,
): IAutoMovieResult<IAutoMovieHumanTrunkMassPlacement.IPlacement> {
  const y: number = target[1];
  const frame: ReturnType<IAutoMovieViewPart["axis"]["at"]> = part.axis.at(y);
  if (
    Math.abs(frame.origin[1] - y) > 1e-9 ||
    frame.origin[2] !== 0 ||
    frame.u.some(
      (value: number, axis: number): boolean => value !== [1, 0, 0][axis],
    ) ||
    frame.v.some(
      (value: number, axis: number): boolean => value !== [0, 0, 1][axis],
    )
  )
    return fail("mass placement needs the actual level world-X/Z trunk source");
  const prepared: ReturnType<typeof AutoMovieEngineLoftViewSource.create> =
    AutoMovieEngineLoftViewSource.create(part);
  if (prepared === null || prepared.source === null)
    return fail(`mass wall source failed: ${JSON.stringify(prepared?.diagnostics ?? "girth source unavailable")}`);
  const valuesResult: ReturnType<typeof AutoMovieEngineLoftViewRead.values> =
    AutoMovieEngineLoftViewRead.values(prepared.source, y);
  if (!valuesResult.success) return valuesResult;
  const values: typeof valuesResult.value = valuesResult.value;
  const across: number = target[2] - frame.origin[2];
  if (across < -values.extents[3]! || across > values.extents[1]!)
    return fail(`mass apex across ${across} mm is outside its actual source wall`);
  const point: ReturnType<typeof AutoMovieEngineLoftSectionNative.point> =
    AutoMovieEngineLoftSectionNative.point(values);
  function z(phi: number): number {
    return point(phi)[1];
  }
  const phase: number | null = AutoMovieEngineIllinois.root(
    (phi: number): number => z(phi) - across,
    facing === 1 ? -Math.PI / 2 : Math.PI / 2,
    facing === 1 ? Math.PI / 2 : (3 * Math.PI) / 2,
    1e-9,
    100,
  );
  if (
    phase === null ||
    Math.abs(phase) === Infinity ||
    Math.abs(z(phase) - across) > 1e-9
  )
    return fail("mass wall across query has no admitted source root");
  const local: [number, number] = point(phase);
  const origin: AutoMovieVector3Tuple = [
    frame.origin[0] + local[0],
    y,
    target[2],
  ];
  const amplitude: number = facing * (target[0] - origin[0]);
  if (Math.abs(amplitude) === Infinity || amplitude <= 0)
    return fail(`mass apex leaves no positive AP projection above its source wall: ${amplitude} mm`);
  return {
    success: true,
    value: {
      centre: [y, phase < 0 ? phase + 2 * Math.PI : phase],
      origin,
      normal: [facing, 0, 0],
      amplitude,
    },
  };
}

/*
 * A refused mass placement with its reason.
 */
function fail(reason: string): IAutoMovieResultFailure {
  return { success: false, reason };
}
