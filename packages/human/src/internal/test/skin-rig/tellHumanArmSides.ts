/**
 * Print the outer and the inner line of the left arm of a stored skin and the daylight between it and the trunk, on the bound arm
 * and on the hanging one of the standing pose, in millimetres.
 *
 * Run
 * `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/source.ts src/internal/test/skin-rig/tellHumanArmSides.ts <digest> [person]`
 * from packages/human. The digest names an archive under `node_modules/.cache/automovie/archive/skin`. No picture is drawn.
 */
import { AutoMovieGeometryMath, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieHumanBodyMeasures, IAutoMovieHumanPreparedSkin, IAutoMovieHumanSkinInstance, IAutoMovieVector3 } from "@automovie/interface";

import { HUMAN_CAPTURE_STANCES } from "../../../executable/capture/HUMAN_CAPTURE_STANCES";
import { prepareHumanCaptureStance } from "../../../executable/capture/prepareHumanCaptureStance";
import { prepareHumanCaptureStand } from "../../../executable/capture/prepareHumanCaptureStand";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { prepareHumanSkinContours } from "../../garment-wearer/prepareHumanSkinContours";
import { readHumanInspectionSkin } from "./readHumanInspectionSkin";
import { HUMAN_TEST_PEOPLE } from "../people/HUMAN_TEST_PEOPLE";

/** Millimetres below the joint of the shoulder, on the bone. */
const WAYS: readonly number[] = Array.from({ length: 20 }, (_, i) => -20 + 10 * i);
/** Millimetres above the joint of the shoulder, over the ground. */
const LEVELS: readonly number[] = Array.from({ length: 24 }, (_, i) => 50 - 10 * i);
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

function main([digest, person = "averageMan"]: readonly string[]): void {
  const skin: IAutoMovieHumanPreparedSkin = readHumanInspectionSkin(digest!);
  const body: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(HUMAN_TEST_PEOPLE[person as keyof typeof HUMAN_TEST_PEOPLE].params);
  const instance: IAutoMovieHumanSkinInstance = skin.instantiate();
  const tell = (title: string): void => {
    const positions: Float64Array = Float64Array.from(instance.positions(), (one) => 1000 * one);
    let [low, high]: [number, number] = [Infinity, -Infinity];
    for (let i: number = 1; i < positions.length; i += 3) [low, high] = [Math.min(low, positions[i]!), Math.max(high, positions[i]!)];
    const at = (name: string): IAutoMovieVector3 => AutoMovieGeometryVector3.scale(instance.resolvedBones().find(({ bone }) => bone === name)!.worldPosition, 1000);
    const [shoulder, elbow]: [IAutoMovieVector3, IAutoMovieVector3] = [at("leftUpperArm"), at("leftLowerArm")];
    const along: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.subtract(elbow, shoulder));
    const ahead: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.cross(AutoMovieGeometryVector3.cross(along, { x: 1, y: 0, z: 0 }), along));
    // The left side lies at negative depths of the picture seen from the side.
    const across: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(along, ahead);
    const outer: IAutoMovieVector3 = across.z > 0 ? AutoMovieGeometryVector3.scale(across, -1) : across;
    const cut: ReturnType<typeof prepareHumanSkinContours> = prepareHumanSkinContours({ positions, indices: skin.bodyMesh.indices! });
    console.log(`== ${person} ${title}, ${(high - low).toFixed(0)} high, joint ${(shoulder.y - low).toFixed(0)} up and ${(-shoulder.z).toFixed(0)} out, acromion ${(body.acromialHeight - shoulder.y + low).toFixed(0)}, armpit ${(body.axillaHeight - shoulder.y + low).toFixed(0)}, bone ${AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.subtract(elbow, shoulder)).toFixed(0)}, ${(AutoMovieGeometryMath.acos(-along.y) * 180 / Math.PI).toFixed(1)} degrees from the plumb line`);
    const sides: (readonly [number, number, number, number])[] = WAYS.map((way) => {
      const point: IAutoMovieVector3 = AutoMovieGeometryVector3.add(shoulder, AutoMovieGeometryVector3.scale(along, way));
      const offs: IAutoMovieVector3[] = cut(point, along).flatMap(({ points }) => points).map((one) => AutoMovieGeometryVector3.subtract(one, point)).filter((off) => AutoMovieGeometryVector3.length(off) < 170);
      // Beside the trunk the inner side is that of the skin around the bone alone, so only a plane that leaves the trunk tells it.
      const [out, deep]: [number[], number[]] = [offs.map((off) => AutoMovieGeometryVector3.dot(off, outer)), offs.map((off) => AutoMovieGeometryVector3.dot(off, ahead))];
      return [Math.max(...out), -Math.min(...out), Math.max(...deep), -Math.min(...deep)];
    });
    (["outside", "inside", "front", "back"] as const).forEach((name, i) =>
      console.log(`  ${name} from ${WAYS[0]} by 10: ${sides.map((side) => (side[i]! > 165 ? "-" : side[i]!.toFixed(0))).join(" ")}`));
    console.log(`  level: outer line, daylight from in front | ${LEVELS.map((level) => {
      const spans: [number, number][] = cut({ ...shoulder, y: shoulder.y + level }, UP)
        .map(({ points }): [number, number] => [Math.min(...points.map(({ z }) => -z)), Math.max(...points.map(({ z }) => -z))])
        .filter(([, to]) => to > 40).sort((a, b) => a[0] - b[0]);
      let [reach, gap]: [number, string] = [spans[0]?.[1] ?? 0, "-"];
      for (const [from, to] of spans.slice(1)) {
        if (from > reach) gap = `${reach.toFixed(0)} to ${from.toFixed(0)}`;
        reach = Math.max(reach, to);
      }
      return `${level} ${reach.toFixed(0)} ${gap}`;
    }).join(", ")}`);
  };
  tell("bound");
  const answer = instance.applyPose({
    root: null, values: prepareHumanCaptureStance(skin.model.rig!, prepareHumanCaptureStand(body, skin.restBones))(HUMAN_CAPTURE_STANCES.standing),
  });
  if (!answer.success) throw new Error(JSON.stringify(answer.errors));
  tell("standing");
  instance.dispose();
}

main(process.argv.slice(2));
