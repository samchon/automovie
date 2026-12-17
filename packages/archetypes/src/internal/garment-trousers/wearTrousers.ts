import {
  AutoMovieCoreGarmentEquilibrium,
  AutoMovieCoreGarmentWearer,
  AutoMovieCorePlanarHull,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieError,
  IAutoMovieGarmentPattern,
  IAutoMovieGarmentTopology,
  IAutoMovieGarmentWearer,
  IAutoMovieResult,
  IAutoMovieVector2 as Point,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { AutoMovieArchetypeTrousers as Trousers } from "../../garment/AutoMovieArchetypeTrousers";
import type { IGarmentRing } from "../garment-section/IGarmentRing";
import { garmentRing } from "../garment-section/garmentRing";
import { measureGarmentStrain } from "../garment-section/measureGarmentStrain";
import type { ITrouserWearStation } from "./ITrouserWearStation";
import { trouserError } from "./trouserError";

interface IRing {
  readonly center: Vector;
  readonly walk: (
    side: AutoMovieHumanSide,
    face: number,
  ) => (
    t: number,
  ) => Point;
}

type Result<T> = IAutoMovieResult<T, IAutoMovieError, null>;

const perimeter = AutoMovieCorePlanarHull.preparePerimeter("x", "y");
const SIDES = ["left", "right"] as const;

/**
 * Place every sewn row on the wearer's own section at its drop below the
 * waist. Each row bridges concavities with the section's convex hull and
 * stands off by the Steiner offset, its surplus girth over the hull divided
 * by 2π, so the placed row keeps its sewn length. On the torso, points keep
 * their sewn arc fraction between the centre front and back. On each leg
 * from the fork down, the inseam stays at the medial crossing and the front
 * and back quarters share the ring by their sewn widths. A torso section
 * that separates into the legs takes the hull of both.
 * The rise ends horizontally, so rows near the fork differ in height by
 * less than their centre seam points differ along the crotch curve. Between
 * the full seat and the fork, as in the kinematic fit, a point blends its
 * share of the seat row with its flat abscissa from the crotch tip on the
 * fork row, by a weight with level ends. It then stands off the skin's
 * convex section at its own level.
 * Each region is prepared once, so every row reuses one snapshot of the skin.
 * This kinematic placement only starts the drape: straight rows cannot
 * follow a flaring hip without shear. The cut then settles under gravity
 * and its fabric with the waistband held. Admit the settled drape only if
 * no face's principal stretch exceeds the limit.
 */
export function wearTrousers(
  rise: number,
  stations: readonly ITrouserWearStation[],
  topology: IAutoMovieGarmentTopology,
  pattern: IAutoMovieGarmentPattern,
  { wearer, waist, fabric, standoff, clearance, stretch, speed, steps, iterations }: Trousers.IWear,
): Result<Trousers.IWorn> {
  if (!(standoff >=
    0))
    return refuse("standoff", standoff, "Expected a nonnegative initial distance.");
  if (!(stretch >=
    0))
    return refuse("stretch", stretch, "Expected a nonnegative extension limit.");
  const cutTorso = AutoMovieCoreGarmentWearer.prepareSection(wearer, "pelvis");
  const top = cutTorso(waist);
  if (!top.success) return top;
  const { left, front, up } = top.value;
  const { positions: skin } = wearer;
  const count: number = skin.length / 3;
  // Each leg section sees only its own side of the sagittal plane.
  const lateral: Float64Array = new Float64Array(count);
  for (let i: number = 0; i < count; ++i)
    lateral[i] = left.x * (skin[3 *
      i]! -
      waist.x) + left.y * (skin[3 * i +
      1]! -
      waist.y) +
      left.z * (skin[3 * i + 2]! - waist.z);
  const legs: Record<AutoMovieHumanSide, IAutoMovieGarmentWearer> = {
    left: {
      ...wearer,
      accepts: (i: number): boolean => lateral[i]! > 0 && (wearer.accepts?.(i) ?? true),
    },
    right: {
      ...wearer,
      accepts: (i: number): boolean => lateral[i]! < 0 && (wearer.accepts?.(i) ?? true),
    },
  };
  const cutLeg: Record<AutoMovieHumanSide, ReturnType<typeof AutoMovieCoreGarmentWearer.prepareSection>> = {
    left: AutoMovieCoreGarmentWearer.prepareSection(legs.left, "pelvis"),
    right: AutoMovieCoreGarmentWearer.prepareSection(legs.right, "pelvis"),
  };
  const elevation = (p: Vector): number => up.x * (p.x -
    waist.x) +
    up.y * (p.y -
    waist.y) +
    up.z * (p.z -
    waist.z);
  const level = (drop: number): Vector => ({
    x: waist.x - drop * up.x,
    y: waist.y - drop * up.y,
    z: waist.z - drop * up.z,
  });
  /** Planar coordinates of a point relative to a centre. */
  const local = (p: Vector, center: Vector): Point => {
    const [dx, dy, dz] = [p.x - center.x, p.y - center.y, p.z - center.z];
    return {
      x: left.x * dx + left.y * dy + left.z * dz,
      y: front.x * dx + front.y * dy + front.z * dz,
    };
  };
  const world = (p: Point, center: Vector): Vector => ({
    x: center.x + p.x * left.x + p.y * front.x,
    y: center.y + p.x * left.y + p.y * front.y,
    z: center.z + p.x * left.z + p.y * front.z,
  });
  /** The leg axis through the hip, knee and ankle centres, at a drop. */
  function axis(side: AutoMovieHumanSide, drop: number): Vector | null {
    const hip: Vector | undefined = wearer.joints[`${side}UpperLeg` as const];
    const knee: Vector | undefined = wearer.joints[`${side}LowerLeg` as const];
    const ankle: Vector | undefined = wearer.joints[`${side}Foot` as const];
    if (!hip || !knee || !ankle) return null;
    const [a, b] = -drop >= elevation(knee) ? [hip, knee] : [knee, ankle];
    const span: number = elevation(b) - elevation(a);
    if (!(span < 0)) return null;
    const t: number = (-drop - elevation(a)) / span;
    return {
      x: a.x + t * (b.x - a.x),
      y: a.y + t * (b.y - a.y),
      z: a.z + t * (b.z - a.z),
    };
  }
  type Section = { center: Vector; points: readonly Point[] };
  function leg(side: AutoMovieHumanSide, drop: number): Result<Section> {
    const center: Vector | null = axis(side, drop);
    if (center === null)
      return refuse(`wearer.joints.${side}UpperLeg`, wearer.joints, "Supply the hip, knee and ankle centres, descending.");
    const cut = cutLeg[side](center);
    return cut.success
      ? { success: true, value: { center, points: cut.value.points } }
      : cut;
  }
  function torso(drop: number): Result<Section> {
    const center: Vector = level(drop);
    const cut = cutTorso(center);
    if (cut.success)
      return { success: true, value: { center, points: cut.value.points } };
    // Below the crotch the fabric spans both thighs.
    const points: Point[] = [];
    for (const side of SIDES) {
      const part = leg(side, drop);
      if (!part.success) return part;
      const shift: Point = local(part.value.center, center);
      for (const p of part.value.points)
        points.push({ x: p.x + shift.x, y: p.y + shift.y });
    }
    return { success: true, value: { center, points } };
  }
  const widths: Map<string, number> = new Map();
  const heights: Map<string, number> = new Map();
  for (const s of stations) {
    widths.set(`${s.row}:${s.side}:${s.face}`, s.width);
    heights.set(`${s.row}:${s.side}`, s.height);
  }
  const width = (row: number, side: AutoMovieHumanSide, face: number): number =>
    widths.get(`${row}:${side}:${face}`) ?? 0;
  const half = (row: number, side: AutoMovieHumanSide): number => width(row, side, 1) +
    width(row, side, -1);
  const rings: Map<string, IRing> = new Map();
  /** The torso ring of a row, or one leg's ring when a side is given. */
  function ring(row: number, side: AutoMovieHumanSide | null): Result<IRing> {
    const key: string = `${row}:${side}`;
    const known: IRing | undefined = rings.get(key);
    if (known) return { success: true, value: known };
    const drop: number = rise - heights.get(`${row}:${side ?? "left"}`)!;
    const cut: Result<Section> = side === null ? torso(drop) : leg(side, drop);
    if (!cut.success) return cut;
    const girth: number = side === null
      ? half(row, "left") + half(row, "right")
      : half(row, side);
    const offset: number = Math.max(
      standoff,
      (girth - perimeter(cut.value.points)) / (2 * Math.PI),
    );
    const curve: IGarmentRing | null = garmentRing(cut.value.points, offset);
    if (curve === null)
      return refuse("wearer", drop, "The section at this drop spans no area.");
    const walks: Map<string, (t: number) => Point> = new Map();
    const enclosed = (): Result<IRing> => refuse(
      "wearer",
      drop,
      "The section does not enclose its anatomical centre.",
    );
    if (side === null) {
      // A torso half runs from the centre front to the centre back.
      const [from, to] = [
        curve.cross({ x: 0, y: 1 }, true),
        curve.cross({ x: 0, y: 1 }, false),
      ];
      if (from === null || to === null) return enclosed();
      for (const s of SIDES)
        walks.set(`${s}:1`, curve.between(from, to, (p: Point): boolean => (s === "left" ? 1 : -1) * p.x > 0));
    } else {
      // A leg face runs from the inseam between the legs. Its share of the
      // ring is its sewn share of the row, so the outseam follows the cut.
      const sign: number = side === "left" ? 1 : -1;
      const [medial, lateral] = [
        curve.cross({ x: 1, y: 0 }, sign < 0),
        curve.cross({ x: 1, y: 0 }, sign > 0),
      ];
      if (medial === null || lateral === null) return enclosed();
      const ahead: number = (((lateral -
        medial) %
        curve.length) +
        curve.length) %
        curve.length;
      const forward: number = curve.at(medial + ahead / 2).y > 0 ? 1 : -1;
      const front: number = width(row, side, 1) / half(row, side);
      walks.set(`${side}:1`, (t: number): Point =>
        curve.at(medial + forward * t * front * curve.length),
      );
      walks.set(`${side}:-1`, (t: number): Point =>
        curve.at(medial - forward * t * (1 - front) * curve.length),
      );
    }
    const value: IRing = {
      center: cut.value.center,
      walk: (s: AutoMovieHumanSide, face: number) => walks.get(`${s}:${side === null ? 1 : face}`)!,
    };
    rings.set(key, value);
    return { success: true, value };
  }
  /**
   * A sewn point on one leg ring, measured from the inseam. Near the crotch
   * both rings can reach across the sagittal plane. Each leg keeps half the
   * standoff on its own side, so the legs meet flat between the thighs.
   */
  function onLeg(
    row: number,
    side: AutoMovieHumanSide,
    face: number,
    arc: number,
  ): Result<Vector> {
    const own = ring(row, side);
    if (!own.success) return own;
    const p: Vector = world(
      own.value.walk(side, face)(arc / width(row, side, face)),
      own.value.center,
    );
    const sign: number = side === "left" ? 1 : -1;
    const across: number = sign * standoff / 2 -
      (left.x * (p.x -
        waist.x) +
        left.y * (p.y -
        waist.y) +
        left.z * (p.z -
        waist.z));
    if (sign * across <= 0) return { success: true, value: p };
    return {
      success: true,
      value: {
        x: p.x + across * left.x,
        y: p.y + across * left.y,
        z: p.z + across * left.z,
      },
    };
  }
  /** A sewn point on the torso ring, measured from the centre seam. */
  function onTorso(
    row: number,
    side: AutoMovieHumanSide,
    face: number,
    arc: number,
  ): Result<Vector> {
    const body = ring(row, null);
    if (!body.success) return body;
    const total: number = half(row, side);
    return {
      success: true,
      value: world(
        body.value.walk(side, 1)((face > 0 ? arc : total - arc) / total),
        body.value.center,
      ),
    };
  }
  let seat: number = 0;
  let fork: number = 0;
  for (const s of stations) {
    if (s.height > 0 && s.blend === 0) seat = Math.max(seat, s.row);
    if (s.height >= 0) fork = Math.max(fork, s.row);
  }
  /** Keep a point out of the skin's convex section at its own level, or out of either thigh below the crotch. */
  function project(p: Vector): Result<Vector> {
    const drop: number = -elevation(p);
    const center: Vector = level(drop);
    const body = cutTorso(center);
    const parts: { center: Vector; points: readonly Point[] }[] = [];
    if (body.success) parts.push({ center, points: body.value.points });
    else
      for (const side of SIDES) {
        const part = leg(side, drop);
        if (part.success) parts.push(part.value);
      }
    let q: Vector = p;
    for (const part of parts) {
      const curve: IGarmentRing | null = garmentRing(part.points, standoff);
      const r: Point = local(q, part.center);
      const length: number = Math.hypot(r.x, r.y);
      if (curve === null || length === 0) continue;
      const s: number | null = curve.cross(
        { x: r.x / length, y: r.y / length },
        true,
      );
      if (s === null) continue;
      const edge: Point = curve.at(s);
      const reach: number = Math.hypot(edge.x, edge.y);
      if (length < reach)
        q =
          world({ x: r.x * reach / length, y: r.y * reach / length }, part.center);
    }
    return { success: true, value: q };
  }
  /** A station placed on one side of the wearer, before any standoff below the seat. */
  function place(
    s: ITrouserWearStation,
    side: AutoMovieHumanSide,
  ): Result<Vector> {
    // The fork row already closes each leg around its thigh.
    if (s.height < 0 || s.row === fork)
      return onLeg(s.row, side, s.face, s.arc);
    if (s.blend === 0) return onTorso(s.row, side, s.face, s.arc);
    const above = onTorso(
      seat,
      side,
      s.face,
      s.arc / width(s.row, side, s.face) * width(seat, side, s.face),
    );
    if (!above.success) return above;
    const below = onFork(side, s.face, s.abscissa);
    if (!below.success) return below;
    // Blend within the sections only. Each row keeps its own level.
    const a: Point = local(
      above.value,
      level(rise - heights.get(`${seat}:left`)!),
    );
    const b: Point = local(below.value, level(rise));
    const w: number = s.blend;
    return {
      success: true,
      value: world(
        { x: a.x + w * (b.x - a.x), y: a.y + w * (b.y - a.y) },
        level(rise - s.height),
      ),
    };
  }
  // Every quarter row's centre seam abscissa from the crotch tip.
  const starts: Map<string, number> = new Map();
  for (const s of stations)
    starts.set(`${s.row}:${s.side}:${s.face}`, s.abscissa - s.arc);
  const gaps: Map<string, Vector> = new Map();
  /**
   * Half the gap from this side's centre seam point to the other side's.
   * Both sides share the centre seam and the fork, so each row moves by it
   * at the centre seam and by none at the side seam, as in the kinematic fit.
   */
  function gap(s: ITrouserWearStation): Result<Vector> {
    const key: string = `${s.row}:${s.side}:${s.face}`;
    const known: Vector | undefined = gaps.get(key);
    if (known) return { success: true, value: known };
    const ends: Vector[] = [];
    for (const side of [
      s.side,
      s.side === "left" ? "right" : "left",
    ] as const) {
      const end = place(
        {
          ...s,
          side,
          arc: 0,
          abscissa: starts.get(`${s.row}:${side}:${s.face}`)!,
          width: width(s.row, side, s.face),
        },
        side,
      );
      if (!end.success) return end;
      ends.push(end.value);
    }
    const [own, other] = ends as [Vector, Vector];
    const value: Vector = {
      x: (other.x - own.x) / 2,
      y: (other.y - own.y) / 2,
      z: (other.z - own.z) / 2,
    };
    gaps.set(key, value);
    return { success: true, value };
  }
  /** The station of a fork row quarter at a sewn distance from the crotch point. */
  const forkStation = (
    side: AutoMovieHumanSide,
    face: number,
    arc: number,
  ): ITrouserWearStation =>
    ({
      side,
      face,
      row: fork,
      height: 0,
      blend: 1,
      arc,
      abscissa: arc,
      width: width(fork, side, face),
    });
  /** Each fork quarter's placed vertices by sewn distance from the crotch point. */
  const forks: Map<string, { arcs: number[]; points: Vector[] }> = new Map();
  /**
   * A point on the placed fork row, linear between its vertices. The row
   * above the fork puts its vertices between the fork row's columns.
   * Following the polygon rather than the ring keeps the chord's sagitta
   * out of the strip between them.
   */
  function onFork(
    side: AutoMovieHumanSide,
    face: number,
    abscissa: number,
  ): Result<Vector> {
    const key: string = `${side}:${face}`;
    let row = forks.get(key);
    if (row === undefined) {
      const total: number = width(fork, side, face);
      const arcs: number[] = [0, total];
      for (const s of stations)
        if (
        s.row === fork &&
        s.side === side &&
        s.face === face
      )
        arcs.push(s.arc);
      arcs.sort((a: number, b: number): number => a - b);
      const unique: number[] = arcs.filter(
        (a: number, k: number): boolean => k === 0 || a - arcs[k - 1]! > 1e-12,
      );
      const shift = gap(forkStation(side, face, 0));
      if (!shift.success) return shift;
      const points: Vector[] = [];
      for (const arc of unique) {
        const p = place(forkStation(side, face, arc), side);
        if (!p.success) return p;
        const share: number = 1 - arc / total;
        points.push({
          x: p.value.x + share * shift.value.x,
          y: p.value.y + share * shift.value.y,
          z: p.value.z + share * shift.value.z,
        });
      }
      row = { arcs: unique, points };
      forks.set(key, row);
    }
    const { arcs, points } = row;
    let k: number = 0;
    while (k + 2 < arcs.length && arcs[k + 1]! < abscissa) ++k;
    const [a, b] = [points[k]!, points[k + 1]!];
    const t: number = (abscissa - arcs[k]!) / (arcs[k + 1]! - arcs[k]!);
    return {
      success: true,
      value: {
        x: a.x + t * (b.x - a.x),
        y: a.y + t * (b.y - a.y),
        z: a.z + t * (b.z - a.z),
      },
    };
  }
  const result: Float64Array = new Float64Array(3 * stations.length);
  for (const [i, s] of stations.entries()) {
    const part = place(s, s.side);
    if (!part.success) return part;
    let p: Vector = part.value;
    if (s.height >= 0) {
      const shift = gap(s);
      if (!shift.success) return shift;
      const share: number = 1 - s.arc / width(s.row, s.side, s.face);
      p =
        { x: p.x + share * shift.value.x, y: p.y + share * shift.value.y, z: p.z + share * shift.value.z };
    }
    const placed = s.height > 0 && s.blend > 0
      ? project(p)
      : { success: true as const, value: p };
    if (!placed.success) return placed;
    result.set([placed.value.x, placed.value.y, placed.value.z], 3 * i);
  }
  // The waistband holds its row. The legs hang from it under gravity.
  const pins: readonly number[] = topology.rims.find((rim) => rim.names.every((
    name,
  ) => name === "waist"))?.particles ??
    [];
  let lowest: number = 0;
  for (const s of stations) lowest = Math.min(lowest, s.height);
  const settled = AutoMovieCoreGarmentEquilibrium.settle({
    topology,
    pattern,
    fabric,
    positions: result,
    pins,
    wearer,
    clearance,
    origin: waist,
    length: rise - lowest,
    steps,
    iterations,
    stretch,
    speed,
  });
  if (!settled.success) return settled;
  const { positions } = settled.value;
  // Admit the settled drape on its own measure, not the solver's.
  const strain: Trousers.IStrain | null = measureGarmentStrain(
    topology,
    pattern,
    positions,
  );
  if (strain === null)
    return refuse("wearer", waist, "A settled face collapsed.");
  if (!(strain.principal.value - 1 <= stretch))
    return refuse("stretch", { stretch, strain }, "The settled drape stretches a face beyond the admitted extension.");
  return {
    success: true,
    value: {
      positions,
      strain,
      placed: result,
      steps: settled.value.steps,
      speed: settled.value.speed,
    },
  };
}

function refuse(
  path: string,
  value: unknown,
  reason: string,
): IAutoMovieResult.IFailure<null, IAutoMovieError> {
  return {
    success: false,
    value: null,
    errors: [trouserError(path, value, reason)],
  };
}
