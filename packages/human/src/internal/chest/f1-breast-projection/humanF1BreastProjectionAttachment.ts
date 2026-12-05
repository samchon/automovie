import { AutoMovieEngineConstructionPortCurve, AutoMovieEngineLoftViewFullSource, AutoMovieEngineNaturalSpline, AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieLoftRelief, IAutoMovieLoftViewFullSource, IAutoMovieSolidSurface } from "@automovie/interface";
import type { AutoMovieHumanF1BreastProjection } from "../../../generation/AutoMovieHumanF1BreastProjection";
import { HUMAN_F1_BREAST_PROJECTION_MARGIN } from "./HUMAN_F1_BREAST_PROJECTION_MARGIN";
import { humanF1BreastProjectionMirror } from "./humanF1BreastProjectionMirror";
import { humanF1BreastProjectionNet } from "./humanF1BreastProjectionNet";
import { humanF1BreastProjectionSmoother } from "./humanF1BreastProjectionSmoother";
import { humanF1BreastProjectionWindow } from "./humanF1BreastProjectionWindow";
import { humanSegmentFrameUnit } from "../../kinematics/segment-frame/humanSegmentFrameUnit";


type IAttachmentPlan = AutoMovieHumanF1BreastProjection.IAttachmentPlan;

/** Read the actual chord changes and distribute them across the two owners. */
export function humanF1BreastProjectionAttachment(
  original: IAttachment,
  current: IAttachment,
  underbust: number,
): IAttachmentPlan {
  const count: number = current.loop.shape?.length ?? 0;
  const empty: IAttachmentPlan = { advance: 0, wall: [] };
  if (count === 0 || original.loop.shape?.length !== count) return empty;
  const prior: AutoMovieVector3Tuple[] | null = chords(original, count);
  const next: AutoMovieVector3Tuple[] | null = chords(current, count);
  if (prior === null || next === null) return empty;
  const frame = current.breast.axis.at(current.breast.stations[0]!);
  const axis: AutoMovieVector3Tuple = humanSegmentFrameUnit(
    AutoMovieEngineSolidVector.cross(frame.v, frame.u),
  );
  const reach: number[] = next.map((chord): number =>
    AutoMovieEngineSolidVector.dot(chord, axis),
  );
  const delta: number[] = next.map((chord, k): number =>
    AutoMovieEngineSolidVector.dot(
      AutoMovieEngineSolidVector.sub(chord, prior[k]!),
      axis,
    ),
  );
  const low: number = Math.min(...delta);
  const high: number = Math.max(...delta);
  const baseline: number = Math.max(
    ...prior.map((chord): number => Math.hypot(...chord)),
  );
  // Reversed axial chords bury the mound. Very long forward chords leave a
  // lip whose load also needs to be shared by the two existing owners.
  const severity: number = Math.max(-Math.min(...reach), high - 2 * baseline);
  const share: number = baseline > 0 ? humanF1BreastProjectionSmoother(severity / baseline) : 0;
  const span: number =
    current.breast.stations.at(-1)! - current.breast.stations[0]! - current.rail;
  const advance: number = share * Math.max(-(high + low) / 2, -span / 2);
  const residual: number[] = delta.map((value): number =>
    share === 0 ? Math.max(0, value) : value + advance,
  );
  if (residual.every((value: number): boolean => value === 0))
    return { advance, wall: [] };

  const { loop } = current;
  const height: (phase: number) => number = AutoMovieEngineNaturalSpline.periodic(
    residual,
  );
  const margin: number = HUMAN_F1_BREAST_PROJECTION_MARGIN + 0.4 * share;
  const fade: (s: number, t: number) => number = humanF1BreastProjectionWindow(loop, margin);
  const s0: number = loop.centre.station * 1000;
  const ds: number = loop.semi.stationMetres * 1000;
  const dt: number = loop.sense * loop.semi.phaseRadians;
  const relief: IAutoMovieLoftRelief = humanF1BreastProjectionNet(
    "trunk.mammary.wall",
    loop,
    (s: number, t: number): number => {
      const x: number = (s - s0) / ds;
      const y: number = (t - loop.centre.phase) / dt;
      const radius: number = Math.hypot(x, y);
      const phase: number = Math.atan2(y, x);
      // Fade inside the discarded footprint and toward the lower fold.
      const inner: number = humanF1BreastProjectionSmoother((radius - 0.25) / 0.4);
      const upper: number = humanF1BreastProjectionSmoother((Math.cos(phase) + 0.48) / 0.65);
      const shift: number = height(phase);
      const lower: number = shift < 0 ? 0.8 * share : 0;
      const fold: number = lower + (1 - lower) * upper;
      const floor: number = share === 0 ? 1 : humanF1BreastProjectionSmoother((s - underbust) / 19);
      return fade(s, t) * inner * fold * shift * floor;
    },
    margin,
    share === 0 ? -Infinity : underbust,
  );
  relief.axis = axis;
  return { advance, wall: [relief, humanF1BreastProjectionMirror(relief, relief.name + ".twin")] };
}

type IAttachment = AutoMovieHumanF1BreastProjection.IAttachment;

/** Read the same angular correspondence as the mammary port. */
function chords(
  attachment: IAttachment,
  count: number,
): AutoMovieVector3Tuple[] | null {
  const { trunk, breast, loop, rail } = attachment;
  const chest: IAutoMovieLoftViewFullSource.IReader = AutoMovieEngineLoftViewFullSource.create(
    trunk,
  );
  const mound: IAutoMovieLoftViewFullSource.IReader = AutoMovieEngineLoftViewFullSource.create(
    breast,
  );
  const station: number = mound.domain[0] + rail;
  const ring: (phase: number) => AutoMovieVector3Tuple = mound.pointAt(
    station,
  );
  const skin: AutoMovieVector3Tuple[] = AutoMovieEngineConstructionPortCurve.chart(loop, count).addresses.map(
    ([s, t]): AutoMovieVector3Tuple => chest.point(s, t),
  );
  const surface: IAutoMovieSolidSurface = {
    name: breast.name,
    orientation: 1,
    point: (s: number, t: number): AutoMovieVector3Tuple =>
      s === station ? ring(t) : mound.point(s, t),
    jet: mound.jet,
  };
  const phases = AutoMovieEngineConstructionPortCurve.correspondence(
    { surface, station, into: 1 },
    skin,
    "angle",
  );
  return phases.success
    ? skin.map((p, k): AutoMovieVector3Tuple =>
        AutoMovieEngineSolidVector.sub(ring(phases.value[k]!), p),
      )
    : null;
}
