import { AutoMovieEngineLoftSectionNative, AutoMovieEngineLoftViewRead } from "@automovie/engine";
import type { IAutoMovieHumanHeadDomeHost, IAutoMovieLoftSectionFrame } from "@automovie/interface";

export function radius(host: IAutoMovieHumanHeadDomeHost.IHost): number {
  const inputsResult = AutoMovieEngineLoftViewRead.values(
    host.source,
    host.station,
  );
  if (!inputsResult.success)
    throw new Error(`Dome parent ${host.part.name}: ${inputsResult.reason}`);
  const inputs = inputsResult.value;
  const frame: IAutoMovieLoftSectionFrame = host.frame;
  const local: [number, number] = [frame.u, frame.v].map(
    (direction: [number, number, number]): number =>
      direction.reduce(
        (sum: number, value: number, i: number): number =>
          sum + value * (host.point[i]! - frame.origin[i]!),
        0,
      ),
  ) as [number, number];
  const read: ReturnType<
    ReturnType<typeof AutoMovieEngineLoftSectionNative.phase>
  > = AutoMovieEngineLoftSectionNative.phase(inputs)(
    Math.atan2(local[1], local[0]),
  );
  const speed: number = Math.hypot(...read.t);
  const turn: number = Math.abs(
    read.t[0] * read.tt[1] - read.t[1] * read.tt[0],
  );
  const radius: number = speed ** 3 / turn;
  if (radius <= 0 || Math.abs(radius) === Infinity)
    throw new Error(
      `Dome parent ${host.part.name} has no positive transverse curvature`,
    );
  return radius;
}
