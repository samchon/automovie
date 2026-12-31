import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_RIG } from "../test/EXCAVATOR_RIG";
import { acceptStaged } from "../test/acceptStaged";
import { readStaged } from "../test/readStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import type { IProblemView } from "./IProblemView";
import { createContent } from "./createContent";
import { numberProblemRigs } from "./numberProblemRigs";
import { standingFrame } from "./standingFrame";
import { writeFrameContent } from "./writeFrameContent";

const STILL = { x: 0, y: 0, z: 0, w: 1 } as const;
const NAME = { type: "world" } as const;

describe("standingFrame and writeFrameContent for carried and aligned", (): void => {
  const staging: IAutoMovieResolvedStaging = acceptStaged(
    readStaged({
      ...TRIAL_SETTING,
      id: "carried-aligned-standing",
      end: atMoment("end"),
      bodies: [placeBody("machine", EXCAVATOR_RIG)],
      statements: [momentAt("begin", 0), momentAt("end", 1)],
    }),
  );

  const worldFrame = (
    position: IAutoMovieRigidTransform["position"],
    rotation: IAutoMovieRigidTransform["rotation"] = STILL,
  ): Extract<IAutoMovieResolvedFrame, { readonly type: "fixed" }> => ({
    type: "fixed",
    body: -1,
    link: -1,
    site: -1,
    transform: { position, rotation },
  });

  const derive = (
    rule: IAutoMovieResolvedFrameDerived["rule"],
    of: readonly IAutoMovieResolvedFrame[],
  ): IAutoMovieResolvedFrameDerived => ({
    type: "derived",
    rule,
    of,
    bodies: new Int32Array(),
    statements: new Int32Array(),
    moment: -1,
  });

  test("standingFrame folds carried and aligned of static frames and returns null when any subframe moves", (): void => {
    const rotY90 = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
    const frameA = worldFrame({ x: 1, y: 2, z: 0 }, STILL);
    const fromB = worldFrame({ x: 0, y: 2, z: 0 }, STILL);
    const toC = worldFrame({ x: 3, y: 5, z: 0 }, rotY90);

    const staticCarried = derive(
      { type: "carried", frame: NAME, from: NAME, to: NAME },
      [frameA, fromB, toC],
    );
    const foldedCarried = standingFrame(staging, staticCarried);
    assert.ok(foldedCarried !== null);
    // Relative vector (1, 0, 0) rotated 90° around +Y becomes (0, 0, -1), added to (3, 5, 0) -> (3, 5, -1).
    assert.ok(AutoMovieGeometryVector3.distance(foldedCarried.position, { x: 3, y: 5, z: -1 }) < 1e-12);
    assert.ok(1 - Math.abs(AutoMovieGeometryQuaternion.dot(foldedCarried.rotation, rotY90)) < 1e-12);

    const staticAligned = derive(
      { type: "aligned", place: NAME, attitude: NAME },
      [frameA, toC],
    );
    const foldedAligned = standingFrame(staging, staticAligned);
    assert.ok(foldedAligned !== null);
    assert.deepEqual(foldedAligned.position, frameA.transform.position);
    assert.ok(1 - Math.abs(AutoMovieGeometryQuaternion.dot(foldedAligned.rotation, rotY90)) < 1e-12);

    const moving: IAutoMovieResolvedFrame = {
      type: "fixed",
      body: 0,
      link: 1,
      site: -1,
      transform: TRIAL_ORIGIN,
    };
    assert.equal(
      standingFrame(staging, derive({ type: "carried", frame: NAME, from: NAME, to: NAME }, [moving, fromB, toC])),
      null,
    );
    assert.equal(
      standingFrame(staging, derive({ type: "aligned", place: frameA.type === "fixed" ? NAME : NAME, attitude: NAME }, [frameA, moving])),
      null,
    );
  });

  test("writeFrameContent writes carried and aligned moving frames deterministically", (): void => {
    const movingA: IAutoMovieResolvedFrame = { type: "fixed", body: 0, link: 0, site: -1, transform: TRIAL_ORIGIN };
    const movingB: IAutoMovieResolvedFrame = { type: "fixed", body: 0, link: 1, site: -1, transform: TRIAL_ORIGIN };
    const { rig } = staging.bodies[0]!;
    const view: IProblemView = {
      props: {
        staging,
        schedule: { seconds: Float64Array.of(0, 1), phases: [], missed: [] },
        reads: { roots: Int32Array.of(0), ties: [], statements: [], bodies: [] },
        pieces: [],
        violations: [],
        spans: [],
      },
      problem: {} as IProblemView["problem"],
      frame: TRIAL_ORIGIN,
      image: {
        hand: 1,
        side: STILL,
        bodies: new Map([
          [
            0,
            {
              symmetry: -1,
              turns: rig.links.map(() => STILL),
              origins: rig.links.map(() => ({ x: 0, y: 0, z: 0 })),
              links: Int32Array.from(rig.links, (_, i) => i),
              coordinates: Int32Array.from(rig.coordinates, (_, i) => i),
              factors: Float64Array.from(rig.coordinates, () => 1),
              back: STILL,
            },
          ],
        ]),
      },
      names: new Map([
        [
          0,
          {
            place: 0,
            links: new Map(rig.links.map((_, i) => [i, i])),
            coordinates: new Map(rig.coordinates.map((_, i) => [i, i])),
          },
        ],
      ]),
      rigNumber: numberProblemRigs(),
    };

    const carriedContent = createContent(1, { start: 0, end: 1 });
    assert.equal(
      writeFrameContent(
        carriedContent,
        view,
        derive({ type: "carried", frame: NAME, from: NAME, to: NAME }, [movingA, movingB, movingA]),
      ),
      true,
    );
    assert.ok(carriedContent.read().includes("carried"));

    const alignedContent = createContent(1, { start: 0, end: 1 });
    assert.equal(
      writeFrameContent(
        alignedContent,
        view,
        derive({ type: "aligned", place: NAME, attitude: NAME }, [movingA, movingB]),
      ),
      true,
    );
    assert.ok(alignedContent.read().includes("aligned"));
  });
});
