import type {
  IAutoMovieConstraintError,
  IAutoMovieMotionMoved,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieGeometryGroundImprint } from "../../space/AutoMovieGeometryGroundImprint";
import { prepareFirstAfter } from "../keyframes/keyframeSearch/prepareFirstAfter";
import type { IImprintColumn } from "./IImprintColumn";
import { admitGroundImprintContacts } from "./admitGroundImprintContacts";
import { settleImprint } from "./settleImprint";

/** Settle each press once, then bind local column histories to film time. */
export function prepareImprintField(
  props: AutoMovieGeometryGroundImprint.IField,
): IAutoMovieResult<IAutoMovieMotionMoved.ISurface, IAutoMovieConstraintError, null> {
  const { level, material: { spacing, compression, repose } } = props;
  const admitted = admitGroundImprintContacts(props, "redistributed");
  if (!admitted.success) return admitted;
  const limit: number = repose === 90
    ? Infinity
    : spacing * (Math.tan(repose * Math.PI / 180) / Math.SQRT2);
  const grid = new Map<number, Map<number, IImprintColumn>>();
  function column(x: number, z: number): IImprintColumn {
    let row = grid.get(x);
    if (!row) grid.set(x, row = new Map());
    let node = row.get(z);
    if (!node) row.set(z, node = { x, z, height: 0, history: [] });
    return node;
  }
  function refusal(
    path: string,
    value: number,
  ): IAutoMovieResult.IFailure<null, IAutoMovieConstraintError> {
    return { success: false, value: null, errors: [{
      domain: "constraint", severity: "error", kind: "physics",
      path: "$input." + path, value, expected: "A representable displacement grid.",
      reason: "The settled support cannot be represented at this scale.",
      fix: "Rescale the footprint, spacing and depth or increase the repose angle.",
    }] };
  }
  if (limit <= 0) return refusal("material.repose", repose);
  for (const [i, stamp] of admitted.value.stamps.entries())
    if (!settleImprint(stamp, spacing, compression, limit, column)) {
      const index: number = admitted.value.prints[i]!.contact;
      return refusal(
        "contacts[" + index + "].load",
        props.contacts[index]!.load,
      );
    }
  const rows = new Map<number, Map<number, (t: number) => number>>();
  for (const [x, row] of grid) {
    const readers = new Map<number, (t: number) => number>();
    for (const [z, { history }] of row) {
      if (!history.length) continue;
      // Own elevation addition can overflow binary64 at extreme scale.
      if (history.some(([, h]) => Math.abs(level + h) === Infinity))
        return refusal("level", level);
      const after = prepareFirstAfter(history.length, (i) => history[i]![0]);
      readers.set(z, (t) => history[after(t) - 1]?.[1] ?? 0);
    }
    if (readers.size) rows.set(x, readers);
  }
  function index(p: number): number {
    const n: number = Math.round(p / spacing);
    return p < n * spacing ? n - 1 : n;
  }
  return { success: true, value: { at: (t) => (x, z) => {
    const i: number = index(x);
    const j: number = index(z);
    const left = rows.get(i);
    const right = rows.get(i + 1);
    const a: number = left?.get(j)?.(t) ?? 0;
    const b: number = right?.get(j)?.(t) ?? 0;
    const c: number = left?.get(j + 1)?.(t) ?? 0;
    const d: number = right?.get(j + 1)?.(t) ?? 0;
    if (!(a || b || c || d)) return {
      height: level, normal: { x: 0, y: 1, z: 0 }, velocity: { x: 0, y: 0, z: 0 },
    };
    const x0: number = i * spacing;
    const z0: number = j * spacing;
    const width: number = (i + 1) * spacing - x0;
    const depth: number = (j + 1) * spacing - z0;
    const u: number = (x - x0) / width;
    const v: number = (z - z0) / depth;
    const near: number = (1 - u) * a + u * b;
    const far: number = (1 - u) * c + u * d;
    const height: number = level + ((1 - v) * near + v * far);
    const dx: number = ((1 - v) * (b - a) + v * (d - c)) / width;
    const dz: number = (far - near) / depth;
    const norm: number = Math.hypot(dx, 1, dz);
    // Own interpolation or normal length can overflow binary64.
    if (Math.abs(height) === Infinity || norm === Infinity)
      throw new RangeError("Unrepresentable imprint sample.");
    return { height, normal: { x: -dx / norm, y: 1 / norm, z: -dz / norm }, velocity: { x: 0, y: 0, z: 0 } };
  } } };
}
