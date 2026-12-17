import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanColliderPlacementPlaced } from "../collider-placement/IHumanColliderPlacementPlaced";
import { prepareHumanColliderPlacement } from "../collider-placement/prepareHumanColliderPlacement";
import { prepareHumanPostureBones } from "../reference-frames/prepareHumanPostureBones";
import { motionCompilerEntry } from "../test/motions/motionCompilerEntry";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import type { ISolids } from "./ISolids";
import { placed } from "./placed";
import { prepareSolidsAt } from "./prepareSolidsAt";

test("self closure poses the wrist and opposing solids only, retaining profile order and multiplicity", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const original: IAutoMovieMotionHumanBody = context.body;
  const bones: IAutoMovieResolvedBones =
    prepareHumanPostureBones(original)(context.entry.posture);
  const requests: AutoMovieHumanoidBone[][] = [];
  const body: IAutoMovieMotionHumanBody = {
    ...original,
    colliders: {
      ...original.colliders,
      segments: [...original.colliders.segments, ...original.colliders.segments.slice().reverse()],
    },
    poseResolution: {
      ...original.poseResolution,
      prepareBones(names: readonly AutoMovieHumanoidBone[]): IAutoMovieSkeletonPoseResolution.IBoneDemand {
        const demand: IAutoMovieSkeletonPoseResolution.IBoneDemand =
          original.poseResolution.prepareBones(names);
        return {
          ...demand,
          map(pose: IAutoMoviePose): IAutoMovieResolvedBones {
            requests.push([...names]);
            return demand.map(pose);
          },
        };
      },
      resolveMap(): never {
        throw new Error("The closing hand must not resolve every bone.");
      },
    },
  };
  // Cutting unrelated branches leaves every retained multiply in its original
  // order. Require exact metres and quaternion components, including zero sign.
  function same(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
    assert.equal(actual.x, expected.x);
    assert.equal(actual.y, expected.y);
    assert.equal(actual.z, expected.z);
  }
  for (const side of ["left", "right"] as const) {
    requests.length = 0;
    const solids: ISolids = requireMotionValue(prepareSolidsAt(
      { ...context, body }, { type: "site", site: "chest" }, side, 0,
    ));
    const wrist: AutoMovieHumanoidBone = `${side}Hand`;
    const expected: IAutoMovieResolvedBone = bones[AutoMovieCoreBoneIndex[wrist]]!;
    same(solids.wrist!.point, expected.worldPosition);
    same(solids.wrist!.rotation, expected.worldRotation);
    assert.equal(solids.wrist!.rotation.w, expected.worldRotation.w);
    const obstacles: IHumanColliderPlacementPlaced[] = prepareHumanColliderPlacement(body)(bones)
      .filter(({ bone }: IHumanColliderPlacementPlaced): boolean =>
        !bone.startsWith(side) || !/LowerArm|Hand|Thumb|Index|Middle|Ring|Little/.test(bone),
      );
    // Count performed wrist projections, not the posture solver's separately
    // prepared empty requests.
    assert.deepEqual(requests.filter((names: AutoMovieHumanoidBone[]): boolean =>
      names.includes(wrist),
    ), [[...new Set([
      wrist,
      ...obstacles.map((part: IHumanColliderPlacementPlaced): AutoMovieHumanoidBone => part.bone),
    ])]]);
    const reference: IAutoMovieCurlChainUntilContact.ICollider[] = placed(obstacles);
    assert.ok(reference.length > 0);
    assert.equal(solids.colliders.length, reference.length);
    reference.forEach(({ shape, frame }: IAutoMovieCurlChainUntilContact.ICollider, i: number): void => {
      const actual: IAutoMovieCurlChainUntilContact.ICollider = solids.colliders[i]!;
      assert.equal(actual.shape, shape);
      same(actual.frame.position, frame.position);
      same(actual.frame.rotation, frame.rotation);
      assert.equal(actual.frame.rotation.w, frame.rotation.w);
    });
  }
});

test("a live profile is captured once per closure, even for the excluded wrist", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  type Segment = IAutoMovieMotionHumanColliders.ISegment;
  const source: Segment = context.body.colliders.segments.find(
    (segment: Segment): boolean => segment.shapes.length !== 0,
  )!;
  const reads: string[] = [];
  let bone: string = "leftHand";
  const segment: Segment = {
    ...source,
    get bone(): string { reads.push("bone"); return bone; },
    get offset(): Segment["offset"] { reads.push("offset"); return source.offset; },
    get rotation(): Segment["rotation"] { reads.push("rotation"); return source.rotation; },
    get shapes(): Segment["shapes"] { reads.push("shapes"); return source.shapes; },
  };
  const body: IAutoMovieMotionHumanBody = {
    ...context.body,
    colliders: { ...context.body.colliders, segments: [segment] },
  };
  for (const name of ["leftHand", "rightHand", "leftLowerArm", "rightLowerArm"]) {
    bone = name;
    reads.length = 0;
    const solids: ISolids = requireMotionValue(prepareSolidsAt(
      { ...context, body }, { type: "site", site: "chest" }, "left", 0,
    ));
    assert.deepEqual(reads, [
      "bone", "offset", "offset", "offset",
      "rotation", "rotation", "rotation", "rotation", "shapes",
    ]);
    assert.equal(solids.colliders.length, name.startsWith("left") ? 0 : source.shapes.length);
  }
});
