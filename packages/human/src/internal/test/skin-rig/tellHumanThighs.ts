/**
 * Print how far the inner sides of both thighs of a stored skin stand from the middle of the body, bound and standing, with
 * the bones that carry them.
 *
 * Run
 * `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/source.ts src/internal/test/skin-rig/tellHumanThighs.ts <digest> [person]`
 * from packages/human. The digest names an archive under `node_modules/.cache/automovie/archive/skin`. No picture is drawn.
 */
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieHumanPreparedSkin, IAutoMovieHumanSkinInstance, IAutoMovieVector3 } from "@automovie/interface";
import { readFileSync } from "node:fs";

import { HUMAN_CAPTURE_STANCES } from "../../../executable/capture/HUMAN_CAPTURE_STANCES";
import { prepareHumanCaptureStance } from "../../../executable/capture/prepareHumanCaptureStance";
import { prepareHumanCaptureStand } from "../../../executable/capture/prepareHumanCaptureStand";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { partHumanLegs } from "../../profile-loft/limb/partHumanLegs";
import { HUMAN_SKIN_ARCHIVE_LIMIT } from "../../skin-rig/archive/HUMAN_SKIN_ARCHIVE_LIMIT";
import { decodeHumanSkin } from "../../skin-rig/archive/decodeHumanSkin";
import { HUMAN_TEST_PEOPLE } from "../people/HUMAN_TEST_PEOPLE";

/** Height of a row, millimetres. */
const ROW: number = 10;

function main([digest, person = "averageMan"]: readonly string[]): void {
  const bytes: Buffer = readFileSync(`node_modules/.cache/automovie/archive/skin/${digest}`);
  const { __metadata__: { identity } } = JSON.parse(bytes.toString("utf8", 8, 8 + Number(bytes.readBigUInt64LE(0)))) as { __metadata__: { identity: string } };
  const skin: IAutoMovieHumanPreparedSkin = decodeHumanSkin(bytes, identity, HUMAN_SKIN_ARCHIVE_LIMIT);
  const { positions: bound, normals, targets = [], skin: binding } = skin.bodyMesh;
  const body = humanBodyAnatomyResolve(HUMAN_TEST_PEOPLE[person as keyof typeof HUMAN_TEST_PEOPLE].params);
  const stand = prepareHumanCaptureStand(body, skin.restBones);
  const instance: IAutoMovieHumanSkinInstance = skin.instantiate();
  const answer = instance.applyPose({ root: null, values: prepareHumanCaptureStance(skin.model.rig!, stand)(HUMAN_CAPTURE_STANCES.standing) });
  if (!answer.success) throw new Error(JSON.stringify(answer.errors));
  const posed: Float64Array = instance.positions();
  const at = (name: string): IAutoMovieVector3 => skin.restBones.find(({ bone }) => bone === name)!.worldPosition;
  const [hip, ankle]: IAutoMovieVector3[] = [at("leftUpperLeg"), at("leftFoot")];
  const crotch: number = 1000 * ankle!.y + body.inseam;
  const point = ({ x, y, z }: IAutoMovieVector3): [number, number, number] => [1000 * Math.abs(z), 1000 * y, 1000 * x];
  const plane: ReturnType<typeof partHumanLegs> = partHumanLegs(body.thighCircumference, crotch, point(hip!), point(ankle!));
  console.log(`${person}: legs turn by ${stand.UpperLeg.toFixed(2)}, crotch ${crotch.toFixed(0)}, shapes ${targets.map(({ name }, i) => [name, instance.morphWeights()[i]!] as const)
    .filter(([name, weight]) => weight && /Leg/.test(name)).map(([name, weight]) => `${name} ${weight.toFixed(2)}`).join(", ")}`);
  const { joints, boneIndices, weights, influences = 4 } = binding!;
  const moved = (v: number): number => targets.reduce((sum, { indices, positions }, i) => {
    const share: number = instance.morphWeights()[i]!;
    const k: number = share ? (indices ? indices.indexOf(v) : v) : -1;
    return k < 0 ? sum : sum + share * positions[3 * k + 2]!;
  }, 0);
  /** The vertex nearest to the middle in each row on one side, by where it lies in `from`. */
  const nearest = (from: ArrayLike<number>, side: 1 | -1): ReadonlyMap<number, number> => {
    const rows: Map<number, number> = new Map();
    for (let v: number = 0; v < from.length / 3; ++v) {
      let own: number = 0;
      for (let k: number = influences * v; k < influences * (v + 1); ++k) if (joints[boneIndices[k]!]!.startsWith(side > 0 ? "right" : "left")) own += weights[k]!;
      if (own < 0.5) continue;
      const row: number = Math.round(1000 * from[3 * v + 1]! / ROW);
      const best: number | undefined = rows.get(row);
      if (best === undefined || side * from[3 * v + 2]! < side * from[3 * best + 2]!) rows.set(row, v);
    }
    return rows;
  };
  const [left, right, still]: ReadonlyMap<number, number>[] = [nearest(posed, -1), nearest(posed, 1), nearest(bound, -1)];
  console.log("height: left and right skin standing | the left one: height, forward and way from the middle bound, for the plane there, what the shapes add, bones | bound skin nearest in this row, for the plane");
  for (let row: number = Math.round((crotch + 20) / ROW); row * ROW > crotch - 230; --row) {
    const [l, r, s]: (number | undefined)[] = [left!.get(row), right!.get(row), still!.get(row)];
    if (l === undefined || r === undefined) continue;
    const [forward, height, aside]: number[] = [0, 1, 2].map((d) => 1000 * bound[3 * l + d]!);
    const shares: string = Array.from({ length: influences }, (_, k) => [joints[boneIndices[influences * l + k]!]!, weights[influences * l + k]!] as const)
      .filter(([, weight]) => weight > 0.005).sort((a, b) => b[1] - a[1]).map(([name, weight]) => `${name} ${weight.toFixed(2)}`).join(" ");
    console.log(`${row * ROW}: ${(-1000 * posed[3 * l + 2]!).toFixed(1)} ${(1000 * posed[3 * r + 2]!).toFixed(1)} | ${height!.toFixed(0)} ${forward!.toFixed(0)} ${(-aside!).toFixed(1)} for ${plane(height!).toFixed(1)}, ${(-1000 * moved(l)).toFixed(1)}, ${shares} | ${
      s === undefined ? "-" : `${(-1000 * bound[3 * s + 2]!).toFixed(1)} for ${plane(row * ROW).toFixed(1)}`}`);
  }
  console.log("height standing: by the way forward, way from the middle bound > standing and the share of the normal that faces the other leg");
  for (let height: number = Math.round((crotch + 10) / ROW) * ROW; height > crotch - 180; height -= 2 * ROW) {
    const told: string[] = [-60, -40, -20, 0, 20, 40, 60, 80].map((ahead) => {
      let [best, least]: [number, number] = [-1, 8];
      for (let v: number = 0; v < bound.length / 3; ++v) {
        if (bound[3 * v + 2]! > 0 || bound[3 * v + 2]! < -0.06 || normals![3 * v + 2]! < 0.3) continue;
        const off: number = AutoMovieGeometryMath.hypot(1000 * posed[3 * v]! - ahead, 1000 * posed[3 * v + 1]! - height);
        if (off < least) [best, least] = [v, off];
      }
      return best < 0 ? `${ahead} -` : `${ahead} ${(-1000 * bound[3 * best + 2]!).toFixed(1)} > ${(-1000 * posed[3 * best + 2]!).toFixed(1)} ${normals![3 * best + 2]!.toFixed(2)}`;
    });
    console.log(`${height}: ${told.join(", ")}`);
  }
  instance.dispose();
}

main(process.argv.slice(2));
