/**
 * Search the allowed range of the joints for poses in which the skin collapses.
 *
 * Run
 * `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/source.ts src/executable/range/searchHumanSkinRange.ts f1 arm 150 [archive] [identity]`
 * from packages/human: a person that the capture subjects offer, a limb and a
 * number of mixtures. Without an archive the skin is prepared first. The worst
 * poses of each joint are printed beside the worst of the poses that the
 * whole-body inspection draws. A reading beyond that one names a pose to draw.
 */
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieJointPose,
  IAutoMovieMesh,
} from "@automovie/interface";
import { readFileSync } from "node:fs";

import { HUMAN_REFERENCE_SAMPLING } from "../../internal/model/HUMAN_REFERENCE_SAMPLING";
import { AutoMovieHumanPreparedSkin } from "../../skeleton/skin/AutoMovieHumanPreparedSkin";
import { HUMAN_CAPTURE_PEOPLE } from "../capture/HUMAN_CAPTURE_PEOPLE";
import { HUMAN_CAPTURE_STANCES } from "../capture/HUMAN_CAPTURE_STANCES";
import type { IHumanCapturePoseEntry } from "../capture/IHumanCapturePoseEntry";
import { bareHumanParameters } from "../capture/bareHumanParameters";
import { prepareHumanCapturePose } from "../capture/prepareHumanCapturePose";
import { prepareHumanCaptureStance } from "../capture/prepareHumanCaptureStance";
import { prepareArchive } from "../prepareHumanSkinArchive";
import type { IHumanJointSkinLoss } from "./IHumanJointSkinLoss";
import { listHumanRangePoses } from "./listHumanRangePoses";
import { prepareHumanJointSkinLoss } from "./prepareHumanJointSkinLoss";

/** The joints that move together in a search, on one side of the body. */
const LIMBS: Readonly<Record<string, readonly AutoMovieHumanoidBone[]>> = {
  arm: ["rightUpperArm", "rightLowerArm", "rightHand"],
  hand: [
    "rightThumbMetacarpal", "rightThumbProximal", "rightThumbDistal",
    "rightIndexProximal", "rightIndexIntermediate", "rightIndexDistal",
    "rightLittleProximal", "rightLittleIntermediate", "rightLittleDistal",
  ],
  leg: ["rightUpperLeg", "rightLowerLeg", "rightFoot", "rightToes"],
  trunk: ["spine", "chest", "upperChest", "neck", "head"],
};

function main([person, limb, mixtures, file, identity]: string[]): void {
  const bones: readonly AutoMovieHumanoidBone[] | undefined = LIMBS[limb ?? ""];
  if (!bones) throw new Error(`Name a limb: ${Object.keys(LIMBS).join(", ")}.`);
  const prepared: IAutoMovieHumanPreparedSkin = load(person ?? "", file, identity);
  const mesh: IAutoMovieMesh = prepared.bodyMesh;
  const skin: IAutoMovieMesh["skin"] = mesh.skin;
  if (!skin) throw new Error("The prepared body has no skin.");
  const readings = bones.flatMap((bone) => {
    const read = prepareHumanJointSkinLoss(
      { positions: mesh.positions, indices: mesh.indices, skin }, prepared.skeleton, bone,
    );
    return read ? [{ bone, read, losses: [] as ILoss[] }] : [];
  });
  const has = (joint: IAutoMovieJointPose): boolean => bones.includes(joint.bone);
  const stand: ReturnType<typeof prepareHumanCaptureStance> = prepareHumanCaptureStance(prepared.skeleton);
  const drawn: IHumanCapturePoseEntry[] = Object.entries(HUMAN_CAPTURE_STANCES)
    .map(([name, stance]): IHumanCapturePoseEntry => ({ name, joints: stand(stance) }))
    .filter(({ joints }) => joints.some(has));
  const instance = prepared.instantiate();
  const pose: ReturnType<typeof prepareHumanCapturePose> = prepareHumanCapturePose(prepared);
  const refused: string[] = [];
  const searched: IHumanCapturePoseEntry[] = listHumanRangePoses(prepared.skeleton, bones, Number(mixtures ?? 150));
  for (const [entries, known] of [[drawn, true], [searched, false]] as const)
    for (const { name, joints } of entries) {
      const restored = instance.restore({
        revision: instance.poseRevision, pose: pose(joints), expressionWeights: {},
      });
      if (!restored.success || restored.warnings?.length) {
        refused.push(name);
        continue;
      }
      const posed: ArrayLike<number> = instance.positions();
      for (const { read, losses } of readings) losses.push({ name, known, joints, loss: read(posed) });
    }
  console.log(`${person} ${limb}: ${drawn.length} drawn and ${searched.length} searched poses, past a limit and left out: ${refused.join(", ") || "none"}`);
  for (const { bone, losses } of readings)
    for (const measure of ["hull", "lost", "turned"] as const) {
      const order: ILoss[] = [...losses].sort((a, b) =>
        (measure === "hull" ? 1 : -1) * (a.loss[measure] - b.loss[measure]));
      const known: ILoss | undefined = order.find((one) => one.known);
      const found: ILoss | undefined = order.find((one) => !one.known);
      console.log([
        bone.padEnd(24), measure.padEnd(6),
        `drawn ${known ? tell(known, measure) : "none"}`.padEnd(44),
        `searched ${found ? `${tell(found, measure)} ${found.joints.map(angles).join(" ")}` : "none"}`,
      ].join(" "));
    }
}

/** One pose's reading at one joint. */
interface ILoss {
  name: string;
  known: boolean;
  joints: readonly IAutoMovieJointPose[];
  loss: IHumanJointSkinLoss;
}

function load(name: string, file?: string, identity?: string): IAutoMovieHumanPreparedSkin {
  const person = HUMAN_CAPTURE_PEOPLE[name];
  if (!person) throw new Error(`Name a person: ${Object.keys(HUMAN_CAPTURE_PEOPLE).join(", ")}.`);
  const made: { identity: string; archive: Uint8Array } = file && identity
    ? { identity, archive: new Uint8Array(readFileSync(file)) }
    : prepareArchive({
        revision: person.shape,
        parameters: bareHumanParameters(person.parameters),
        ...HUMAN_REFERENCE_SAMPLING,
        contact: true,
      });
  return AutoMovieHumanPreparedSkin.decode(made.archive, made.identity, AutoMovieGeometryMath.pow(1024, 3));
}

function tell({ name, loss }: ILoss, measure: keyof IHumanJointSkinLoss): string {
  return `${loss[measure].toFixed(3)} ${name}`;
}

function angles({ bone, flexion, abduction, twist }: IAutoMovieJointPose): string {
  return `${bone}(${[flexion, abduction, twist].map((angle) => angle?.toFixed(0) ?? "-").join(",")})`;
}

main(process.argv.slice(2));
