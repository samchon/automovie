/**
 * Print breadth, depth and girth of the trunk of a stored skin at level heights: on the bound figure with the bones that carry
 * its side, on the standing one, and on the standing one without strain and contact.
 *
 * Run
 * `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/source.ts src/internal/test/skin-rig/tellHumanTrunk.ts <digest> [person]`
 * from packages/human. The digest names an archive under `node_modules/.cache/automovie/archive/skin`, and the person of
 * `HUMAN_TEST_PEOPLE` states the measures. No picture is drawn.
 */
import { AutoMovieGeometrySkinning } from "@automovie/geometry";
import type {
  IAutoMovieHumanBodyMeasures, IAutoMovieHumanPreparedSkin, IAutoMovieHumanSkinInstance, IAutoMovieMeshSkin, IAutoMovieResolvedBone, IAutoMovieVector3,
} from "@automovie/interface";
import { readFileSync } from "node:fs";

import { HUMAN_CAPTURE_STANCES } from "../../../executable/capture/HUMAN_CAPTURE_STANCES";
import { prepareHumanCaptureStance } from "../../../executable/capture/prepareHumanCaptureStance";
import { prepareHumanCaptureStand } from "../../../executable/capture/prepareHumanCaptureStand";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { findHumanSkinTape } from "../../garment-wearer/findHumanSkinTape";
import { prepareHumanSkinContours } from "../../garment-wearer/prepareHumanSkinContours";
import { HUMAN_SKIN_ARCHIVE_LIMIT } from "../../skin-rig/archive/HUMAN_SKIN_ARCHIVE_LIMIT";
import { decodeHumanSkin } from "../../skin-rig/archive/decodeHumanSkin";
import { HUMAN_TEST_PEOPLE } from "../people/HUMAN_TEST_PEOPLE";

/** Shares of the stature at which the trunk is read, from the hips to the armpits. */
const LEVELS: readonly number[] = [0.52, 0.56, 0.6, 0.64, 0.67, 0.69, 0.7, 0.71, 0.72, 0.73, 0.74, 0.75, 0.76];
/** Forward, to the left and up of a skin's own coordinates. */
const PLANE = { left: { x: 0, y: 0, z: -1 }, front: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 } } as const;

function main([digest, person = "averageWoman"]: readonly string[]): void {
  const bytes: Buffer = readFileSync(`node_modules/.cache/automovie/archive/skin/${digest}`);
  const { __metadata__: { identity } } = JSON.parse(bytes.toString("utf8", 8, 8 + Number(bytes.readBigUInt64LE(0)))) as { __metadata__: { identity: string } };
  const skin: IAutoMovieHumanPreparedSkin = decodeHumanSkin(bytes, identity, HUMAN_SKIN_ARCHIVE_LIMIT);
  const body: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(HUMAN_TEST_PEOPLE[person as keyof typeof HUMAN_TEST_PEOPLE].params);
  const instance: IAutoMovieHumanSkinInstance = skin.instantiate();
  console.log(`${person}: chest ${body.chestBreadth.toFixed(1)} by ${body.chestDepth.toFixed(1)}, ${body.chestCircumference.toFixed(1)} round, armpit at ${(body.axillaHeight / body.stature).toFixed(3)}`);
  const { joints, boneIndices, weights, influences = 4 }: IAutoMovieMeshSkin = skin.bodyMesh.skin!;
  /** The bones that carry the farthest skin on one side of the trunk at a level of the bound figure. */
  const carried = (positions: Float64Array, height: number, breadth: number): string => {
    const shares: Map<string, number> = new Map();
    let count: number = 0;
    for (let v: number = 0; v < positions.length / 3; ++v) {
      if (Math.abs(positions[3 * v + 1]! - height) > 6 || positions[3 * v + 2]! < 0 || Math.abs(positions[3 * v + 2]! - breadth / 2) > 4) continue;
      ++count;
      for (let k: number = 0; k < influences; ++k) {
        const name: string = joints[boneIndices[influences * v + k]!]!;
        shares.set(name, (shares.get(name) ?? 0) + weights[influences * v + k]!);
      }
    }
    return [...shares].map(([name, sum]): [string, number] => [name, sum / count]).filter(([, share]) => share > 0.005).sort((a, b) => b[1] - a[1])
      .map(([name, share]) => `${name} ${share.toFixed(2)}`).join(", ");
  };
  const tell = (title: string, metres: ArrayLike<number>): void => {
    const positions: Float64Array = Float64Array.from(metres, (one) => 1000 * one);
    let low: number = Infinity;
    for (let i: number = 1; i < positions.length; i += 3) low = Math.min(low, positions[i]!);
    const cut: ReturnType<typeof prepareHumanSkinContours> = prepareHumanSkinContours({ positions, indices: skin.bodyMesh.indices! });
    for (const level of LEVELS) {
      const point: IAutoMovieVector3 = { x: 0, y: low + level * body.stature, z: 0 };
      const tape: ReturnType<typeof findHumanSkinTape> = findHumanSkinTape(cut(point, PLANE.up), point, PLANE);
      if (!tape) continue;
      const span = (axis: "x" | "z"): number =>
        Math.max(...tape.contour.points.map((one) => one[axis])) - Math.min(...tape.contour.points.map((one) => one[axis]));
      console.log(`${title} ${level}: ${span("z").toFixed(1)} broad, ${span("x").toFixed(1)} deep, ${tape.girth.toFixed(1)} round${title === "bound" ? `, side on ${carried(positions, point.y, span("z"))}` : ""}`);
    }
  };
  tell("bound", instance.positions());
  const answer = instance.applyPose({
    root: null, values: prepareHumanCaptureStance(skin.model.rig!, prepareHumanCaptureStand(body, skin.restBones))(HUMAN_CAPTURE_STANCES.standing),
  });
  if (!answer.success) throw new Error(JSON.stringify(answer.errors));
  tell("standing", instance.positions());
  // The same pose by the weights and the shapes alone, so what the first one has beside it comes from the strain and the contact of the skin.
  tell("weights alone", AutoMovieGeometrySkinning.prepareSkinMesh(skin.bodyMesh, skin.restBones)(instance.resolvedBones(), instance.morphWeights()));
  const at = (bones: readonly IAutoMovieResolvedBone[], name: string): string => {
    const { x, y, z } = bones.find(({ bone }) => bone === name)!.worldPosition;
    return [x, y, z].map((one) => (1000 * one).toFixed(1)).join(" ");
  };
  for (const name of ["chest", "leftShoulder", "leftUpperArm", "leftLowerArm"])
    console.log(`${name}: ${at(skin.restBones, name)} bound, ${at(instance.resolvedBones(), name)} standing (forward, up, left)`);
  instance.dispose();
}

main(process.argv.slice(2));
