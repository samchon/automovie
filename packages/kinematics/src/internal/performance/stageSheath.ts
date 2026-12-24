import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionHumanProp as Prop,
  IAutoMovieMotionHumanSheath as Sheath,
  IAutoMovieAffordance as Site,
  IAutoMovieMotionMateSocket as Socket,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

/** Rigid guide from aae68a6b2c^ sheatheProp and prepareSockets. */
export function stageSheath(
  carrier: Prop,
  blade: Prop,
  seat: Socket,
): Sheath.IStaging | null {
  const mouth = carrier.affordances?.find((row) => row.id === seat.mouth);
  const tip = blade.affordances?.find(
    (row) => row.id === seat.tip,
  )?.frame.translation;
  if (
    !mouth ||
    !tip ||
    !(seat.clearance >
    0) ||
    !blade.affordances?.some((
    row,
  ) => row.id === seat.handle)
  )
    return null;
  const reach: number = Math.hypot(tip.x, tip.y, tip.z);
  const travel: number = reach + seat.clearance;
  // The original AXIS bound is in radians about blade +Y.
  if (!(reach > 0 && Math.atan2(Math.hypot(tip.x, tip.z), tip.y) <= 1e-6 &&
    travel > reach && Number.isFinite(travel))) return null;
  const sheath: Sheath.IStaged = {
    carrier: carrier.subject,
    blade: blade.subject,
    handle: seat.handle,
    seat: "sheathSeat",
    entry: "sheathEntry",
    slide: "sheathSlide",
    slider: "sheathSlider",
  };
  const ids = new Set([sheath.seat, sheath.entry, sheath.slide, sheath.slider]);
  if (
    carrier.affordances?.some((row) => ids.has(row.id)) ||
    Object.keys(carrier.points).some((
    id,
  ) => ids.has(id))
  )
    return null;
  const frame = mouth.frame;
  const out: Vector = Q.rotateVector(frame.rotation, { x: 0, y: 1, z: 0 });
  const end: Vector = V.addScaled(frame.translation, out, travel);
  if (![end.x, end.y, end.z].every(Number.isFinite)) return null;
  const rotation = Q.multiply(frame.rotation, { x: 1, y: 0, z: 0, w: 0 });
  const socket: Site = {
    id: sheath.seat,
    kind: "socket",
    frame: { ...frame, rotation },
    extent: null,
  };
  const fixed: Site[] = [
    socket,
    {
      ...socket,
      id: sheath.entry,
      frame: { ...socket.frame, translation: end },
    },
    {
      id: sheath.slider,
      kind: "slider",
      travel,
      extent: null,
      frame: {
        ...frame,
        rotation: Q.multiply(frame.rotation, {
          x: 0,
          y: 0,
          z: Math.SQRT1_2,
          w: Math.SQRT1_2,
        }),
      },
    },
  ];
  function slide(value: number): Site {
    const translation = V.addScaled(
      frame.translation,
      out,
      Math.min(travel, Math.max(0, value)),
    );
    return {
      ...socket,
      id: sheath.slide,
      frame: { ...socket.frame, translation },
    };
  }
  const base: Site[] = [...(carrier.affordances ?? []), ...fixed];
  const points: Record<string, Prop.IPointsEntry> = { ...carrier.points };
  for (const item of [...fixed, slide(0)])
    points[item.id] =
      { point: item.frame.translation, normal: V.scale(out, -1) };
  return {
    sheath,
    carrier: {
      ...carrier,
      points,
      affordances: [...base, slide(0)],
      hasArticulations: true,
      articulate: (state) => ({
        affordances: [...base, slide(state[sheath.slider] ?? 0)],
      }),
    },
    blade: {
      ...blade,
      mounted: {
        prop: carrier.subject,
        point: sheath.seat,
        offset: { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() },
      },
    },
  };
}
