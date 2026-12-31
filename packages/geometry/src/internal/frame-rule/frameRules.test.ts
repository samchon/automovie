import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieRigSolid,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import type { ISurfaceLineBody } from "../surface-line/ISurfaceLineBody";
import { prepareSurfaceLine } from "../surface-line/prepareSurfaceLine";
import type { FrameDoubt } from "./FrameDoubt";
import type { IFramePlace } from "./IFramePlace";
import type { IFrameSurface } from "./IFrameSurface";
import type { IRuledFrame } from "./IRuledFrame";
import { fixFrame } from "./fixFrame";
import { placeAimed } from "./placeAimed";
import { placeAligned } from "./placeAligned";
import { placeBetween } from "./placeBetween";
import { placeCarried } from "./placeCarried";
import { placeMass } from "./placeMass";
import { placeProjected } from "./placeProjected";

const at = (x: number, y: number, z: number): IAutoMovieVector3 => ({
  x,
  y,
  z,
});
const STILL: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const HALF: IAutoMovieQuaternion = { x: 0, y: 1, z: 0, w: 0 };
const X: IAutoMovieVector3 = at(1, 0, 0);
const Y: IAutoMovieVector3 = at(0, 1, 0);
const Z: IAutoMovieVector3 = at(0, 0, 1);
const DOWN: IAutoMovieVector3 = at(0, -1, 0);

/** Links that move and turn evenly from a place, metres and radians per second. */
const LINKS: readonly {
  readonly place: IAutoMovieRigidTransform;
  readonly twist: IFramePlace.ITwist;
}[] = [
  {
    place: {
      position: at(0.2, 3, -0.1),
      rotation: AutoMovieGeometryQuaternion.normalize({ x: 0.1, y: 0.3, z: 0, w: 1 }),
    },
    twist: { linear: at(0.7, -0.2, 1.1), angular: at(-0.1, 0.5, 0.2) },
  },
  {
    place: {
      position: at(1.5, 3.4, 2),
      rotation: AutoMovieGeometryQuaternion.normalize({ x: 0.2, y: 0, z: -0.4, w: 1 }),
    },
    twist: { linear: at(-0.3, 0.2, 0.4), angular: at(0.3, 0.2, -0.6) },
  },
  {
    place: {
      position: at(0.1, 0.2, 0.1),
      rotation: AutoMovieGeometryQuaternion.normalize({ x: 0.1, y: 0.2, z: 0.1, w: 1 }),
    },
    twist: { linear: at(0.1, 0.4, -0.2), angular: at(0.2, -0.3, 0.4) },
  },
];

/** A link at a second, moved by itself or with a velocity that is given. */
function linkAt(link: number, second: number, given: boolean): IFramePlace {
  const { place, twist } = LINKS[link]!;
  const matrix: Float64Array = new Float64Array(36);
  for (let axis: number = 0; axis < 6; ++axis) matrix[7 * axis] = 1;
  return {
    at: {
      position: AutoMovieGeometryVector3.addScaled(place.position, twist.linear, second),
      rotation: AutoMovieGeometryQuaternion.normalize(
        AutoMovieGeometryQuaternion.multiply(
          AutoMovieGeometryQuaternion.fromAxisAngleVector(AutoMovieGeometryVector3.scale(twist.angular, second)),
          place.rotation,
        ),
      ),
    },
    sources: given ? [] : [{ body: 7, link, matrix }],
    given: given ? listTwist(twist) : new Float64Array(6),
  };
}

function listTwist({ linear, angular }: IFramePlace.ITwist): Float64Array {
  return Float64Array.of(
    linear.x,
    linear.y,
    linear.z,
    angular.x,
    angular.y,
    angular.z,
  );
}

/** The velocity of a frame from those of the links that move it. */
function moved({ sources, given }: IFramePlace): Float64Array {
  const sum: Float64Array = given!.slice();
  for (const { link, matrix } of sources) {
    const twist: Float64Array = listTwist(LINKS[link]!.twist);
    for (let row: number = 0; row < 6; ++row)
      for (let column: number = 0; column < 6; ++column)
        sum[row] = sum[row]! + matrix[6 * row + column]! * twist[column]!;
  }
  return sum;
}

function prepare(solid: IAutoMovieRigSolid): ISurfaceLineBody {
  const read = prepareSurfaceLine(solid);
  assert.ok(read.success, JSON.stringify(read));
  return read.value;
}
const BASE = {
  id: "solid",
  material: "wood",
  transform: { position: at(0.1, -0.05, 0.2), rotation: STILL },
};
const BALL: ISurfaceLineBody = prepare({
  ...BASE,
  kind: "sphere",
  radius: 0.9,
});
const BOX: ISurfaceLineBody = prepare({
  ...BASE,
  kind: "box",
  halfExtents: at(2, 0.5, 2),
});
const onto = (link: IFramePlace, solid: ISurfaceLineBody): IFrameSurface => ({
  link,
  solid,
  inWorld: false,
});

const whole = (value: IFramePlace): IRuledFrame => ({
  value,
  shares: [1],
  doubt: null,
});
const HOOK: IAutoMovieRigidTransform = {
  position: at(0.4, -0.2, 0.9),
  rotation: AutoMovieGeometryQuaternion.normalize({ x: 0, y: 0.2, z: 0.5, w: 1 }),
};
const UPRIGHT = { axis: at(0.6, 0.8, 0), toward: Y };
const RULES: Readonly<
  Record<string, (link: (one: number) => IFramePlace) => IRuledFrame>
> = {
  fixed: (link) => whole(fixFrame(link(0), HOOK)),
  carried: (link) => placeCarried(link(0), link(1), link(2)),
  aligned: (link) => placeAligned(link(0), link(1)),
  between: (link) => placeBetween([0, 1, 2].map(link), [1, 2, 0.5]),
  mass: (link) => placeMass([0, 1, 2].map(link), [80, 0, 12]),
  weightless: (link) => placeMass([0, 1].map(link), [0, 0]),
  least: (link) => placeAimed(link(0), link(1), Z, null),
  upright: (link) => placeAimed(link(1), link(2), Z, UPRIGHT),
  behind: (link) => placeAimed(link(0), link(1), AutoMovieGeometryVector3.scale(Z, -1), UPRIGHT),
  ball: (link) =>
    placeProjected(link(0), [onto(link(2), BALL)], DOWN, 1e-3),
  box: (link) => placeProjected(link(0), [onto(link(2), BOX)], DOWN, 1e-3),
  nested: (link) =>
    placeAimed(
      placeBetween([link(0), link(1)], [1, 1]).value,
      fixFrame(link(2), HOOK),
      X,
      null,
    ),
};

describe("Frames that a rule places from others", (): void => {
  test("a velocity is the change over time, whether links or numbers give it", (): void => {
    const step: number = 1e-5;
    for (const [name, rule] of Object.entries(RULES))
      for (const given of [false, true]) {
        const read = (second: number): IRuledFrame =>
          rule((one: number) => linkAt(one, second, given));
        const now: IRuledFrame = read(0);
        assert.equal(now.doubt, null, name);
        const [before, after] = [read(-step).value.at, read(step).value.at];
        const turn: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
          after.rotation,
          AutoMovieGeometryQuaternion.inverse(before.rotation),
        );
        const change: Float64Array = listTwist({
          linear: AutoMovieGeometryVector3.scale(
            AutoMovieGeometryVector3.subtract(after.position, before.position),
            1 / (2 * step),
          ),
          angular: AutoMovieGeometryVector3.scale(turn, (turn.w < 0 ? -2 : 2) / (2 * step)),
        });
        moved(now.value).forEach((speed: number, axis: number): void =>
          assert.ok(
            Math.abs(speed - change[axis]!) < 1e-5,
            `${name}, axis ${axis}: ${speed} against ${change[axis]}`,
          ),
        );
      }
  });

  test("a carried frame keeps its place in the frame of its carrier", (): void => {
    const [before, after] = [linkAt(1, 0, true), linkAt(1, 0.7, true)];
    const { value } = placeCarried(fixFrame(before, HOOK), before, after);
    const { at: expected } = fixFrame(after, HOOK);
    assert.ok(AutoMovieGeometryVector3.distance(value.at.position, expected.position) < 1e-12);
    assert.ok(1 - Math.abs(AutoMovieGeometryQuaternion.dot(value.at.rotation, expected.rotation)) < 1e-12);
  });

  test("the shares of the carriers add up to the whole push", (): void => {
    for (const [name, rule] of Object.entries(RULES)) {
      const { shares } = rule((one: number) => linkAt(one, 0, false));
      const sum: number = shares.reduce((all, share) => all + share, 0);
      assert.ok(Math.abs(sum - 1) < 1e-15, name);
      assert.ok(shares.every((share) => share >= 0), name);
    }
    const links: readonly IFramePlace[] = [0, 1, 2].map((one) =>
      linkAt(one, 0, false),
    );
    assert.deepEqual(placeBetween(links.slice(0, 2), [1, 3]).shares, [
      0.25, 0.75,
    ]);
    // Who aims carries the frame, and what it aims at does not.
    assert.deepEqual(placeAimed(links[0]!, links[1]!, Z, null).shares, [1, 0]);
    // The surface that is met first carries it.
    const surfaces: readonly IFrameSurface[] = [
      onto({ ...links[2]!, at: { position: DOWN, rotation: STILL } }, BOX),
      onto(links[2]!, BALL),
    ];
    assert.deepEqual(
      placeProjected(links[0]!, surfaces, DOWN, 1e-3).shares,
      [0, 0, 1],
    );
  });

  test("a rule that names no single frame gives the one that it assumes, and says why", (): void => {
    const place = (
      position: IAutoMovieVector3,
      rotation: IAutoMovieQuaternion = STILL,
    ): IFramePlace => ({
      at: { position, rotation },
      sources: [],
      given: new Float64Array(6),
    });
    const origin: IFramePlace = place(at(0, 0, 0));
    const above: IFramePlace = place(at(0, 5, 0));
    const box: IFrameSurface = onto(origin, BOX);
    // The least turn that brings +Z to +Y is a quarter turn about -X.
    const quarter: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize({ x: -1, y: 0, z: 0, w: 1 });
    const cases: readonly (readonly [
      frame: IRuledFrame,
      doubt: FrameDoubt,
      rotation: IAutoMovieQuaternion,
      height: number,
    ])[] = [
      [
        placeBetween([origin, place(at(0, 0, 0), HALF)], [1, 1]),
        "attitudes-apart",
        STILL,
        0,
      ],
      [placeAimed(origin, origin, Z, null), "no-direction", STILL, 0],
      [
        placeAimed(origin, above, Z, { axis: Z, toward: Z }),
        "upright-along-axis",
        quarter,
        0,
      ],
      [
        placeAimed(origin, above, Z, { axis: Y, toward: Y }),
        "upright-along-aim",
        quarter,
        0,
      ],
      [
        placeAimed(origin, place(at(0, 0, -2)), Z, null),
        "backwards",
        HALF,
        0,
      ],
      [
        placeAimed(origin, place(at(0, -2, 0)), Y, null),
        "backwards",
        { x: 1, y: 0, z: 0, w: 0 },
        0,
      ],
      [placeProjected(above, [box], Y, 1e-3), "meets-nothing", STILL, 5],
      [placeProjected(above, [], DOWN, 1e-3), "meets-nothing", STILL, 5],
      // +Z points up, as after a tip back from looking along +Z.
      [
        placeProjected(place(at(0, 5, 0), quarter), [box], DOWN, 1e-3),
        "stands-upright",
        STILL,
        0.45,
      ],
    ];
    for (const [{ value, shares, doubt }, expected, rotation, height] of cases) {
      assert.equal(doubt, expected);
      assert.ok(
        1 - Math.abs(AutoMovieGeometryQuaternion.dot(value.at.rotation, rotation)) < 1e-12,
        expected,
      );
      assert.ok(Math.abs(value.at.position.y - height) < 1e-12, expected);
      assert.equal(
        shares.reduce((sum, share) => sum + share, 0),
        1,
      );
    }
  });

  test("a velocity that nobody knows stays unknown", (): void => {
    const unknown: IFramePlace = { ...linkAt(0, 0, true), given: null };
    const known: IFramePlace = linkAt(1, 0, true);
    assert.equal(fixFrame(unknown, HOOK).given, null);
    assert.equal(placeBetween([unknown, known], [1, 1]).value.given, null);
    assert.equal(placeMass([known, unknown], [1, 1]).value.given, null);
  });

  test("relayFrames merges duplicate body-link sources instead of exploding exponentially in nested rules", (): void => {
    let a: IFramePlace = linkAt(0, 0, false);
    let b: IFramePlace = linkAt(1, 0, false);
    for (let depth: number = 0; depth < 6; ++depth) {
      const nextA: IFramePlace = placeBetween([a, b], [2, 1]).value;
      const nextB: IFramePlace = placeBetween([a, b], [1, 2]).value;
      a = nextA;
      b = nextB;
    }
    // Old relayFrames pushed duplicate (body, link) entries at each level, yielding 2^6 = 64 sources;
    // merging identical (body, link) sources keeps sources.length bounded by unique links (2).
    assert.equal(a.sources.length, 2, `expected 2 merged sources, got ${a.sources.length}`);
    assert.equal(b.sources.length, 2, `expected 2 merged sources, got ${b.sources.length}`);
  });
});
