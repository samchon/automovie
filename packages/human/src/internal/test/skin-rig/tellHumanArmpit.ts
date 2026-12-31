/**
 * Print the tapes square to the humerus of a stored skin at several ways below the joint of the shoulder, on the bound arm
 * and on the hanging one of the standing pose. The survey tapes the hanging arm (Gordon et al. 1990, NATICK/TR-90/032).
 *
 * Run
 * `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/source.ts src/internal/test/skin-rig/tellHumanArmpit.ts <digest> [person]`
 * from packages/human. The digest names an archive under `node_modules/.cache/automovie/archive/skin`, and the person of
 * `HUMAN_TEST_PEOPLE` states the girth and the height of the armpit. No picture is drawn.
 */
import { AutoMovieGeometryMath, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieHumanBodyMeasures, IAutoMovieHumanPreparedSkin, IAutoMovieHumanSkinInstance, IAutoMovieVector3 } from "@automovie/interface";

import { HUMAN_CAPTURE_STANCES } from "../../../executable/capture/HUMAN_CAPTURE_STANCES";
import { prepareHumanCaptureStance } from "../../../executable/capture/prepareHumanCaptureStance";
import { prepareHumanCaptureStand } from "../../../executable/capture/prepareHumanCaptureStand";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { findHumanSkinTape } from "../../garment-wearer/findHumanSkinTape";
import { prepareHumanSkinContours } from "../../garment-wearer/prepareHumanSkinContours";
import { readHumanInspectionSkin } from "./readHumanInspectionSkin";
import { HUMAN_TEST_PEOPLE } from "../people/HUMAN_TEST_PEOPLE";

/** Millimetres below the joint of the shoulder, on the bone. */
const WAYS: readonly number[] = [30, 40, 50, 60, 70, 80, 100, 120];

function main([digest, person = "averageWoman"]: readonly string[]): void {
  const skin: IAutoMovieHumanPreparedSkin = readHumanInspectionSkin(digest!);
  const body: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(HUMAN_TEST_PEOPLE[person as keyof typeof HUMAN_TEST_PEOPLE].params);
  const instance: IAutoMovieHumanSkinInstance = skin.instantiate();
  const tell = (title: string): void => {
    const positions: Float64Array = Float64Array.from(instance.positions(), (one) => 1000 * one);
    const at = (name: string): IAutoMovieVector3 =>
      AutoMovieGeometryVector3.scale(instance.resolvedBones().find(({ bone }) => bone === name)!.worldPosition, 1000);
    const [shoulder, elbow]: [IAutoMovieVector3, IAutoMovieVector3] = [at("leftUpperArm"), at("leftLowerArm")];
    const up: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.subtract(elbow, shoulder));
    const front: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.cross(AutoMovieGeometryVector3.cross(up, { x: 1, y: 0, z: 0 }), up));
    const cut: ReturnType<typeof prepareHumanSkinContours> = prepareHumanSkinContours({ positions, indices: skin.bodyMesh.indices! });
    const read = (way: number): string => {
      const point: IAutoMovieVector3 = AutoMovieGeometryVector3.add(shoulder, AutoMovieGeometryVector3.scale(up, way));
      const tape: ReturnType<typeof findHumanSkinTape> = findHumanSkinTape(cut(point, up), point, { left: AutoMovieGeometryVector3.cross(up, front), front, up });
      if (!tape) return `${way.toFixed(0)} none`;
      // An outline that also runs round the trunk reaches over the middle of the body.
      const whole: boolean = tape.contour.points.some(({ z }) => z * shoulder.z < 0);
      return `${way.toFixed(0)} ${whole ? "with the trunk" : tape.girth.toFixed(1)}`;
    };
    const lean: number = 180 - AutoMovieGeometryMath.acos(Math.max(-1, Math.min(1, up.y))) * 180 / Math.PI;
    let low: number = Infinity;
    for (let i: number = 1; i < positions.length; i += 3) low = Math.min(low, positions[i]!);
    if (title === "bound") {
      let high: number = 0;
      for (let i: number = 1; i < positions.length; i += 3) high = Math.max(high, positions[i]!);
      pit = shoulder.y - low - body.axillaHeight;
      console.log(`${(high - low).toFixed(0)} mm high for ${body.stature.toFixed(0)} of ${person}, armpit ${pit.toFixed(1)} below the joint, girth ${body.axillaryArmCircumference.toFixed(1)}`);
    }
    console.log(`${title}, arm ${lean.toFixed(1)} degrees from the plumb line, at the armpit ${read(pit)} | ${WAYS.map(read).join(", ")}`);
  };
  let pit: number = 0;
  tell("bound");
  const answer = instance.applyPose({
    root: null, values: prepareHumanCaptureStance(skin.model.rig!, prepareHumanCaptureStand(body, skin.restBones))(HUMAN_CAPTURE_STANCES.standing),
  });
  if (!answer.success) throw new Error(JSON.stringify(answer.errors));
  tell("standing");
  instance.dispose();
}

main(process.argv.slice(2));
