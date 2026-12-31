import type {
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  atan2Binary64,
  cosBinary64,
  hypotBinary64,
  sinBinary64,
} from "../binary64/binary64Operations";
import { weldDistance } from "../mesh-topology/weldDistance";
import { perpendicularFrame } from "../rigid-transforms/perpendicularFrame";
import {
  addScaled,
  cross,
  dot,
  length,
  normalize,
  scale,
  subtract,
} from "../vectors/vector3";
import type { ILineContact } from "./ILineContact";
import type { ILineStop } from "./ILineStop";
import { wrapCircle } from "./wrapCircle";

/**
 * Lay a taut line from one point to another over a round body, or `null` where it touches none.
 *
 * On a sphere the line stays in the plane of both points and the centre. On a cylinder it
 * is flat across the axis and climbs along it evenly with its length, as a helix.
 *
 * Copyright 2021 DeepMind Technologies Limited. Licensed under the Apache License,
 * Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Follows `mju_wrap` of
 * `src/engine/engine_util_misc.c` of `google-deepmind/mujoco@da8449a12f4c`. Where both
 * points and the centre lie on one line, a sphere takes the plane of its side.
 *
 * @reference [MuJoCo](https://github.com/google-deepmind/mujoco): the wrap of a line
 * round a sphere or a cylinder
 */
export function touchRound(
  body: ILineStop.IRound,
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): ILineContact | null {
  const [p, q] = [subtract(from, body.at), subtract(to, body.at)];
  let across: IAutoMovieVector3;
  if (body.axis) across = body.axis;
  else {
    const normal: IAutoMovieVector3 = cross(p, q);
    const thin: number = weldDistance(length(p) * length(q));
    const over: IAutoMovieVector3 = body.side ? cross(p, body.side) : normal;
    across = length(normal) > thin
      ? normalize(normal)
      : length(over) > 0 ? normalize(over) : perpendicularFrame(normalize(p)).u;
  }
  const { u, v } = perpendicularFrame(across);
  const flat = (point: IAutoMovieVector3): IAutoMovieVector2 => ({
    x: dot(point, u),
    y: dot(point, v),
  });
  const [a, b, side] = [flat(p), flat(q), body.side && flat(body.side)];
  const wrap = wrapCircle(
    a,
    b,
    body.radius,
    side && (side.x || side.y) ? side : null,
  );
  if (!wrap) return null;
  const arc: number = body.radius * Math.abs(wrap.turn);
  const before: number = hypotBinary64(wrap.from.x - a.x, wrap.from.y - a.y);
  const after: number = hypotBinary64(b.x - wrap.to.x, b.y - wrap.to.y);
  const whole: number = before + arc + after;
  const [low, rise] = [dot(p, across), dot(q, across) - dot(p, across)];
  const start: number = atan2Binary64(wrap.from.y, wrap.from.x);
  const at = (
    share: number,
    radius: number = body.radius,
  ): IAutoMovieVector3 => {
    const angle: number = start + share * wrap.turn;
    return addScaled(
      addScaled(
        addScaled(body.at, u, radius * cosBinary64(angle)),
        v,
        radius * sinBinary64(angle),
      ),
      across,
      low + rise * ((before + share * arc) / whole),
    );
  };
  return {
    type: "contact",
    body,
    // Retain held endpoints exactly. Normalizing a reconstructed ulp-sized
    // connector would turn it into a spurious unit direction at the grip.
    from: before === 0 ? from : at(0),
    to: after === 0 ? to : at(1),
    length: hypotBinary64(arc, rise * (arc / whole)),
    turn: Math.abs(wrap.turn),
    radius: body.radius,
    at,
    tangent(share) {
      if (arc === 0) return normalize(subtract(to, from));
      // Differentiate the circular and axial portions by the same share.
      const angle: number = start + share * wrap.turn;
      const run: number = body.radius * wrap.turn;
      return normalize(addScaled(
        addScaled(scale(u, -run * sinBinary64(angle)), v, run * cosBinary64(angle)),
        across, rise * (arc / whole),
      ));
    },
  };
}
