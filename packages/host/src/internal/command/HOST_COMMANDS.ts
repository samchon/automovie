import { BUILD_COMMAND } from "../build/BUILD_COMMAND";
import { CACHE_COMMAND } from "../cache/CACHE_COMMAND";
import { CANDIDATE_COMMAND } from "../candidate/CANDIDATE_COMMAND";
import { CAPTURE_COMMAND } from "../capture/CAPTURE_COMMAND";
import { DOCTOR_COMMAND } from "../doctor/DOCTOR_COMMAND";
import { EXPORT_COMMAND } from "../export/EXPORT_COMMAND";
import { INSPECT_COMMAND } from "../inspect/INSPECT_COMMAND";
import { MOTION_TAKE_COMMAND } from "../motionTake/MOTION_TAKE_COMMAND";
import { PHYSICS_COMMAND } from "../physics/PHYSICS_COMMAND";
import { CHECK_COMMAND } from "../production/check/CHECK_COMMAND";
import { RENDER_COMMAND } from "../render/RENDER_COMMAND";
import { REVIEW_COMMAND } from "../review/REVIEW_COMMAND";
import { TEST_COMMAND } from "../testing/TEST_COMMAND";
import type { IHostCommand } from "./IHostCommand";

/** Every production command, in the order help lists them. */
export const HOST_COMMANDS: readonly IHostCommand[] = [
  DOCTOR_COMMAND,
  INSPECT_COMMAND,
  CAPTURE_COMMAND,
  CHECK_COMMAND,
  TEST_COMMAND,
  MOTION_TAKE_COMMAND,
  PHYSICS_COMMAND,
  RENDER_COMMAND,
  REVIEW_COMMAND,
  CANDIDATE_COMMAND,
  EXPORT_COMMAND,
  BUILD_COMMAND,
  CACHE_COMMAND,
];
