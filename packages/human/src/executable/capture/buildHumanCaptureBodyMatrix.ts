import type {
  IAutoMovieCaptureInstant,
  IAutoMovieMark,
  IAutoMovieMotionSample,
} from "@automovie/interface";
import * as THREE from "three";

import { prepareArmCrossingInspection } from "../../internal/self-contact/prepareArmCrossingInspection";
import { prepareHipCrossingInspection } from "../../internal/self-contact/prepareHipCrossingInspection";
import type { IHumanCaptureAction } from "./IHumanCaptureAction";
import type { IHumanCaptureActionFrame } from "./IHumanCaptureActionFrame";
import type { IHumanCaptureActionScene } from "./IHumanCaptureActionScene";
import type { IHumanCaptureBodyFrame } from "./IHumanCaptureBodyFrame";
import type { IHumanCaptureFraming } from "./IHumanCaptureFraming";
import { humanCaptureBodyDistance } from "./humanCaptureBodyDistance";
import { humanCaptureSphereDistance } from "./humanCaptureSphereDistance";
import { listHumanAbductionFrames } from "./listHumanAbductionFrames";
import { listHumanArmCloseups } from "./listHumanArmCloseups";
import { listHumanCaptureBodyCombinations } from "./listHumanCaptureBodyCombinations";
import { listHumanCaptureBodyEntries } from "./listHumanCaptureBodyEntries";
import { listHumanCaptureBodyFrames } from "./listHumanCaptureBodyFrames";
import { listHumanHipFlexionFrames } from "./listHumanHipFlexionFrames";
import { prepareHumanCaptureCamera } from "./prepareHumanCaptureCamera";
import { prepareHumanCapturePalmReach } from "./prepareHumanCapturePalmReach";
import { prepareHumanCaptureRegion } from "./prepareHumanCaptureRegion";
import type { IHumanVisemeScene } from "./viseme/IHumanVisemeScene";

/**
 * Draw the clinical controls in whole-body or regional cameras.
 *
 * The body sweep places joint angles directly, including the head, eyes
 * and jaw. Keep those requested angles available beside each view. Several
 * cameras may share a placement even when an earlier view is revisited.
 */
export function buildHumanCaptureBodyMatrix(
  input: Omit<IHumanVisemeScene, "mouth">,
  kind: "matrix" | "closeups" | "arm-closeups" | "abduction" | "hip-flexion" | {
    readonly frames: readonly IHumanCaptureBodyFrame[];
    /** Refresh attached geometry once, after all posed transforms are current. */
    readonly onPlaced: () => void;
  },
  centre: THREE.Vector3,
  size: number,
): IHumanCaptureActionScene {
  const { prepared, instance, root, scene, camera }: typeof input = input;
  let source: readonly IHumanCaptureBodyFrame[];
  if (typeof kind !== "string") source = kind.frames;
  else if (kind === "abduction") source = listHumanAbductionFrames();
  else if (kind === "arm-closeups")
    source = listHumanArmCloseups(listHumanCaptureBodyCombinations(prepared.skeleton));
  else if (kind === "hip-flexion") source = listHumanHipFlexionFrames();
  else source = listHumanCaptureBodyFrames(
    listHumanCaptureBodyEntries(
      prepared.skeleton,
      prepareHumanCapturePalmReach(prepared)("chest"),
    ),
    kind,
  );
  const byEntry: Map<number, IHumanCaptureAction> = new Map();
  const samples: Map<IHumanCaptureAction, IAutoMovieMotionSample> = new Map();
  const frames: Pick<IHumanCaptureActionFrame, "action" | "view">[] = [];
  for (const { entry, entryIndex, view } of source) {
    let action: IHumanCaptureAction | undefined = byEntry.get(entryIndex);
    if (action === undefined) {
      action = {
        name: entry.name,
        sample: {
          pose: { skeleton: prepared.skeleton.id, root: null, joints: [...entry.joints] },
          expression: null,
        },
      };
      byEntry.set(entryIndex, action);
      samples.set(action, action.sample);
    }
    frames.push({ action, view });
  }
  // Fit one sphere for all orientations and raised hands. Each regional
  // close-up zooms in from the neutral whole-figure range.
  const fullDistance: number = kind !== "closeups" && kind !== "arm-closeups"
    ? humanCaptureBodyDistance(
        prepared,
        source,
        root.worldToLocal(centre.clone()),
        size,
      )
    : humanCaptureSphereDistance(size / 2);
  const aim: THREE.Vector3 = new THREE.Vector3();
  const place: ReturnType<typeof prepareHumanCaptureCamera> = prepareHumanCaptureCamera(
    camera,
  );
  let frameRegion: ReturnType<typeof prepareHumanCaptureRegion> | undefined;
  let placed: IHumanCaptureAction | undefined;
  const inspect = kind === "hip-flexion" ? prepareHipCrossingInspection :
    kind === "abduction" || kind === "arm-closeups" ? prepareArmCrossingInspection : undefined;
  let regionProbe: ReturnType<typeof prepareHipCrossingInspection> | undefined;
  let findings: ReturnType<NonNullable<typeof regionProbe>["inspect"]> | undefined;
  return {
    frames,
    samples,
    scene,
    camera,
    durationSeconds: frames.length,
    instants: source.map(
      (
        frame: IHumanCaptureBodyFrame,
        seconds: number,
      ): IAutoMovieCaptureInstant => ({
        seconds,
        label: `${frame.entry.name} | ${frame.region?.name ?? "body"} | ${frame.view.name}`,
      }),
    ),
    fps: 1,
    width: input.raster,
    height: input.raster,
    marks: (): readonly IAutoMovieMark[] => [],
    ...(inspect ? {
      inspectPlaced: ({ time }) => {
        if (!placed) throw new Error("Regional pose has not been placed.");
        regionProbe ??= inspect(prepared);
        findings ??= regionProbe.inspect(placed.sample.pose, placed.name);
        return {
          scope: `${input.person}@${kind}`, time, findings,
          coverage: (kind === "hip-flexion" ? ["human.hip-crossings"] :
            ["human.arm-crossings", "human.arm-compression"]).map((check) => ({
              check, key: placed.name, required: false, success: true,
            })),
        };
      },
    } : {}),
    seek: async (seconds: number): Promise<void> => {
      const index: number = Math.max(
        0,
        Math.min(frames.length - 1, Math.floor(seconds)),
      );
      const { action, view }: (typeof frames)[number] = frames[index]!;
      if (placed !== action) {
        findings = undefined;
        placed = undefined;
        instance.applyPose(action.sample.pose);
        root.updateMatrixWorld(true);
        if (typeof kind !== "string") kind.onPlaced();
        placed = action;
      }
      const { region }: IHumanCaptureBodyFrame = source[index]!;
      let distance: number;
      if (region === null) {
        aim.copy(centre);
        distance = fullDistance;
      } else {
        frameRegion ??= prepareHumanCaptureRegion();
        const framing: IHumanCaptureFraming = frameRegion(
          instance.model.bones,
          action,
          region,
        );
        aim.copy(framing.centre);
        distance = framing.distance;
      }
      place(aim, distance, view, region === null ? undefined : fullDistance);
    },
    dispose: () => {
      regionProbe?.dispose();
      input.dispose();
    },
  };
}
