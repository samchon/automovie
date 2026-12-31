import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanApproximation } from "../../test/skin-rig/humanApproximation";
import { HUMAN_FOOT_FORM } from "./HUMAN_FOOT_FORM";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { leadHumanForefoot } from "./leadHumanForefoot";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";

function circularFoot(radius: (place: number) => number): IHumanLimbTube {
  const foot: IHumanLimbTube = {
    reach: { from: 0, root: 0, to: 1.2, depth: 0 },
    girdle: 30,
    frame: (place) => ({ origin: [0, place, 0], front: [0, 0, 1], side: [1, 0, 0], along: [0, 1, 0] }),
    placeOf: ([, y]) => y,
    bearing: ([x, , z]) => ({ direction: Math.atan2(z, x) * 180 / Math.PI, out: AutoMovieGeometrySolidVector.unit([x, 0, z])! }),
    at: (place, turn) => [
      radius(place) * Math.cos(turn * Math.PI / 180), place, radius(place) * Math.sin(turn * Math.PI / 180),
    ],
    over: (point, place, contact) => {
      const { direction } = foot.bearing(point, place);
      contact?.(foot.at(place, direction), foot.frame(place).origin);
      return Math.hypot(point[0], point[2]) - radius(place);
    },
  };
  return foot;
}

test("a ledge between instep and ball leaves a straight dorsal line, fixed sole and one signed contact", () => {
  // A straight profile has known tangents at both ends and at the ball.
  // Lower a single intervening span without changing those three anchors.
  const height = (place: number): number => 47 - 25 * place;
  const radius = (place: number): number =>
    height(place) - 2 * Math.max(0, 1 - ((place - 0.82) / 0.04) ** 2) ** 2;
  const foot = circularFoot(radius);
  const led = leadHumanForefoot(foot, 0.68, 0.94, 1.1);
  for (const place of [0.6, 0.68, 0.94, 1.1, 1.15])
    for (const turn of [0, 45, 90, 135, 270])
      assert.deepEqual(led.at(place, turn), foot.at(place, turn));
  assert.ok(humanApproximation.size(led.at(0.82, 90)[2] - foot.at(0.82, 90)[2], 2));
  for (let i = 68; i <= 110; ++i) {
    const place = i / 100;
    assert.ok(humanApproximation.size(led.at(place, 90)[2], height(place)));
    for (const turn of [0, 210, 270, 330])
      assert.deepEqual(led.at(place, turn), foot.at(place, turn));
  }
  for (const turn of [45, 90, 135, 270]) {
    const skin: AutoMovieVector3Tuple = led.at(0.82, turn);
    const { out } = foot.bearing(skin, 0.82);
    for (const step of [-1, 1]) {
      let contacts = 0;
      const gap = led.over(AutoMovieGeometrySolidVector.add(skin, AutoMovieGeometrySolidVector.scale(out, step)), 0.82, (point) => {
        ++contacts;
        assert.ok(humanApproximation.position(point, skin, radius(0.82)));
      });
      assert.equal(contacts, 1);
      assert.ok(humanApproximation.size(gap, step));
    }
  }
});

test("the dorsal line keeps the ball tangent through the last sizing row to a round pole", () => {
  // A parabola with height 11.5 at the ball and a vertical tangent at
  // the pole has slope -11.5 / (2 * .23) = -25 at the ball.
  const back = (place: number): number => place <= 0.94
    ? 35 - 25 * place
    : 11.5 * Math.sqrt((1.17 - place) / 0.23);
  const raw = circularFoot((place) => {
    assert.ok(place <= 1.17, "sample beyond the pole");
    return back(place) + 2 * Math.max(0, 1 - ((place - 1.1) / 0.06) ** 2) ** 2;
  });
  const foot: IHumanLimbTube = {
    ...raw, reach: { ...raw.reach, to: 1.17, round: [{ from: 0.99, to: 1.17, power: 2 }] },
  };
  const led = leadHumanForefoot(foot, 0.68, 0.94, foot.reach.to);
  for (const place of [0.94, 1.17])
    for (const turn of [0, 45, 90, 135, 270])
      assert.deepEqual(led.at(place, turn), foot.at(place, turn));
  for (let i = 69; i < 117; ++i) {
    const place = i / 100;
    assert.ok(humanApproximation.size(led.at(place, 90)[2], back(place)));
    assert.deepEqual(led.at(place, 270), foot.at(place, 270));
  }
  const top = led.at(1.1, 90);
  assert.ok(humanApproximation.size(foot.at(1.1, 90)[2] - top[2], 2));
  for (const step of [-1, 1])
    assert.ok(humanApproximation.size(led.over(AutoMovieGeometrySolidVector.add(top, [0, 0, step]), 1.1), step));
});

// Offset the fitted ellipse from the bone in both axes. Its top follows
// the same parabola as above with excess depth under the webs.
function broadFoot(rise: (place: number) => number): IHumanLimbTube {
  const foot: IHumanLimbTube = {
    ...circularFoot(() => 1),
    reach: { from: 0, root: 0, to: 1.17, depth: 0, round: [{ from: 0.99, to: 1.17, power: 2 }] },
    at: (place, turn) => {
      const x: number = Math.cos(turn * Math.PI / 180);
      const y: number = Math.sin(turn * Math.PI / 180);
      const radius: number = depth(place) / Math.hypot(x / 3, y);
      return [-7 + radius * x, place, rise(place) + radius * y];
    },
    over: ([x, , z], place, contact) => {
      const centre: AutoMovieVector3Tuple = [-7, place, rise(place)];
      const angle: number = Math.atan2(z - centre[2], x - centre[0]);
      const point: AutoMovieVector3Tuple = foot.at(place, angle * 180 / Math.PI);
      contact?.(point, centre);
      return Math.hypot(x - centre[0], z - centre[2]) - AutoMovieGeometrySolidVector.distance(point, centre);
    },
  };
  return foot;
}

function depth(place: number): number {
  if (place <= 0.94) return 35 - 25 * place;
  const t: number = (place - 0.94) / 0.23;
  return 11.5 * Math.sqrt((1.17 - place) / 0.23) * (1 + t);
}

test("a direct forefoot centre skips the dorsal construction on the sole", () => {
  const foot = broadFoot(() => 3);
  const reference = leadHumanForefoot(foot, 0.68, 0.94, 1.17);
  let tops = 0;
  let projections = 0;
  const over: IHumanLimbTube["over"] = (point, place, contact) => {
    ++projections;
    return foot.over(point, place, contact);
  };
  over.centre = (place) => [-7, place, 3];
  const led = leadHumanForefoot({
    ...foot, over,
    at: (place, turn) => {
      if (turn === 90) ++tops;
      return foot.at(place, turn);
    },
  }, 0.68, 0.94, 1.17);
  for (const place of [0.81, 1.08]) {
    tops = projections = 0;
    for (const z of [-2, 3, 5, 8, 1]) {
      const point: AutoMovieVector3Tuple = [-7, place, z];
      const actual: AutoMovieVector3Tuple[] = [];
      const expected: AutoMovieVector3Tuple[] = [];
      assert.equal(
        led.over(point, place, (skin) => actual.push(skin)),
        reference.over(point, place, (skin) => expected.push(skin)),
      );
      assert.deepEqual(actual, expected);
      if (z === 3) assert.equal(tops, 0);
    }
    assert.equal(tops, 1);
    assert.equal(projections, 3);
  }
});

test("a broad offset forefoot stays convex through both sides and reports the same signed rays near the pole", () => {
  const foot: IHumanLimbTube = broadFoot(() => 3);
  let probes: number = 0;
  const led: IHumanLimbTube = leadHumanForefoot({
    ...foot,
    over: (point, place, contact) => {
      ++probes;
      return foot.over(point, place, contact);
    },
  }, 0.68, 0.94, 1.17);
  for (const place of [1.1141, 1.1256, 1.17 - Number.EPSILON]) {
    const before: number = probes;
    const centre: AutoMovieVector3Tuple = [-7, place, 3];
    const height: number = 11.5 * Math.sqrt((1.17 - place) / 0.23);
    const width: number = 3 * depth(place);
    for (const turn of [-90, 0, 180, 210, 270, 330, 360])
      assert.deepEqual(led.at(place, turn), foot.at(place, turn));
    assert.equal(probes, before);
    let previous: AutoMovieVector3Tuple = led.at(place, 0);
    let chord: AutoMovieVector3Tuple | undefined;
    for (let turn: number = 5; turn <= 180; turn += 5) {
      const point: AutoMovieVector3Tuple = led.at(place, turn);
      const next: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(point, previous);
      assert.ok(next[0] < 0);
      assert.ok(turn <= 90 ? next[2] > 0 : next[2] < 0);
      if (chord) assert.ok(chord[0] * next[2] > chord[2] * next[0]);
      previous = point;
      chord = next;
      if (turn === 180) continue;
      const ray: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(point, centre);
      assert.ok(humanApproximation.size(Math.hypot(ray[0] / width, ray[2] / height), 1));
      const angle: number = turn * Math.PI / 180;
      assert.ok(humanApproximation.direction(ray, [Math.cos(angle), 0, Math.sin(angle)]));
      for (const step of [-0.25, 0.25]) {
        // Move along the ray and out of the section plane. Only the
        // radial component contributes to the clearance.
        const query: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(AutoMovieGeometrySolidVector.add(point, AutoMovieGeometrySolidVector.scale(ray, step)), [0, 2, 0]);
        let contacts: number = 0;
        const gap: number = led.over(query, place, (skin, middle) => {
          ++contacts;
          assert.deepEqual(middle, centre);
          assert.ok(humanApproximation.position(skin, point, height));
        });
        assert.equal(contacts, 1);
        assert.ok(humanApproximation.size(gap, AutoMovieGeometrySolidVector.norm(ray) * step));
        assert.ok(Object.is(led.over(query, place), gap));
      }
    }
    assert.ok(probes - before <= 1, "the section shares one fitted centre across its rays");
  }
  for (const turn of [0, 180]) {
    const side: AutoMovieVector3Tuple = led.at(1.1141, turn);
    assert.ok(humanApproximation.direction(
      AutoMovieGeometrySolidVector.sub(side, led.at(1.1141, turn - 0.01)),
      AutoMovieGeometrySolidVector.sub(led.at(1.1141, turn + 0.01), side),
    ));
  }
});

test("a fitted centre crossing the closing profile preserves the whole forefoot", () => {
  const rise = (place: number): number => 10 * Math.max(0, 1 - Math.abs(place - 1.1) / 0.07);
  const foot: IHumanLimbTube = {
    ...broadFoot(rise),
    rest: {
      rounds: 1, trials: 0, missed: 0, height: 0, held: [], relief: [],
      radii: [1, 1, 1, 1],
      stations: [0.68, 0.94, 1.1, 1.17].map((place) => ({
        place, girth: {}, ratio: 1 / 3, square: 0, side: -7, front: rise(place),
      })),
    },
  };
  const led: IHumanLimbTube = leadHumanForefoot(foot, 0.68, 0.94, 1.17);
  for (const place of [1, 1.1, 1.16])
    for (const turn of [45, 90, 135]) assert.deepEqual(led.at(place, turn), foot.at(place, turn));
});

test("tilted forefoot relief keeps both side tangents and inherited dorsal turns", () => {
  const fitted: IHumanLimbTube = prepareHumanLimbTube(
    HUMAN_FOOT_FORM, [[0, 25, 0], [5, 10, 140]], [0, 1, 0],
    { ballOfFootCircumference: 224, ballBreadth: 94, heelBreadth: 62 },
    undefined, [-1, 0, 0.2],
  );
  const led: IHumanLimbTube = leadHumanForefoot(fitted, 0.68, 0.94, 1.17);
  for (const place of [1.1141, 1.1256]) {
    const { front, side, along } = fitted.frame(place);
    const top: AutoMovieVector3Tuple = fitted.at(place, 90);
    let centre: AutoMovieVector3Tuple | undefined;
    fitted.over(top, place, (_, middle) => { centre = middle; });
    assert.ok(centre);
    assert.deepEqual(fitted.over.centre?.(place), centre);
    const depth: number = AutoMovieGeometrySolidVector.distance(top, centre);
    const scale: number = AutoMovieGeometrySolidVector.distance(led.at(place, 90), centre) / depth;
    assert.ok(scale > 0 && scale < 1);
    for (const edge of [0, 180]) {
      const sense: number = edge === 0 ? 1 : -1;
      const start: AutoMovieVector3Tuple = fitted.at(place, edge);
      for (const step of [0.01, 0.001, 0.0001]) {
        const from: AutoMovieVector3Tuple = fitted.at(place, edge - sense * step);
        const to: AutoMovieVector3Tuple = led.at(place, edge + sense * step);
        assert.ok(humanApproximation.direction(AutoMovieGeometrySolidVector.sub(start, from), AutoMovieGeometrySolidVector.sub(to, start)), `${place} at ${edge} +/-${step}`);
      }
    }
    for (let turn: number = 1; turn < 180; ++turn) {
      const skin: AutoMovieVector3Tuple = led.at(place, turn);
      const ray: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(skin, centre);
      const angle: number = turn * Math.PI / 180;
      const out: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.combine([[Math.cos(angle), side], [Math.sin(angle), front]]);
      assert.ok(AutoMovieGeometrySolidVector.dot(ray, out) > 0 && humanApproximation.direction(ray, out));
      for (const step of [-1, 1]) {
        const gap: number = led.over(AutoMovieGeometrySolidVector.add(skin, AutoMovieGeometrySolidVector.scale(out, step)), place, (point, middle) => {
          assert.deepEqual(middle, centre);
          assert.ok(humanApproximation.position(point, skin, depth));
        });
        assert.ok(humanApproximation.size(gap, step));
      }
    }
    // Follow material points. Their bearings change when depth changes.
    const raw: AutoMovieVector3Tuple[] = [];
    const mapped: AutoMovieVector3Tuple[] = [];
    for (let turn: number = 70; turn <= 130; turn += 10) {
      const point: AutoMovieVector3Tuple = fitted.at(place, turn);
      const ray: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(point, centre);
      const up: number = AutoMovieGeometrySolidVector.dot(ray, front);
      const after: number = Math.atan2(scale * up, AutoMovieGeometrySolidVector.dot(ray, side)) * 180 / Math.PI;
      const skin: AutoMovieVector3Tuple = led.at(place, after);
      assert.ok(humanApproximation.position(skin, AutoMovieGeometrySolidVector.add(point, AutoMovieGeometrySolidVector.scale(front, (scale - 1) * up)), depth));
      raw.push(point);
      mapped.push(skin);
    }
    const bend = (points: AutoMovieVector3Tuple[], i: number): number => AutoMovieGeometrySolidVector.dot(along, AutoMovieGeometrySolidVector.cross(
      AutoMovieGeometrySolidVector.sub(points[i]!, points[i - 1]!), AutoMovieGeometrySolidVector.sub(points[i + 1]!, points[i]!),
    ));
    for (let i: number = 1; i < raw.length - 1; ++i)
      assert.ok(bend(raw, i) * bend(mapped, i) > 0);
  }
});
