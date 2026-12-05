
import { name as handToFaceName } from "./hand-to-face/name";
import { interrupts as handToFaceInterrupts } from "./hand-to-face/interrupts";
import { overlay as handToFaceOverlay } from "./hand-to-face/overlay";
import { ROWS as HAND_TO_FACE_ROWS } from "./hand-to-face/ROWS";
import { turnResolution as handToFaceTurnResolution } from "./hand-to-face/turnResolution";
import { plan as handToFacePlan } from "./hand-to-face/plan";

/**
 * A hand-to-face task of daily living while standing: drinking, sipping, eating
 * with a spoon, biting held food, a phone at the ear, reading a held sheet,
 * brushing the teeth, combing the hair, washing the face and wiping the mouth.
 *
 * Every task takes the drinking task's phases (Alt Murphy et al. 2006, 2011):
 * reach and forward transport to the face, the task at the face, back transport
 * and return. Each is a row of the touch generator
 * (`AutoMovieMotionHumanTouch`) on a region of the performer's own head: the
 * effector is the tip of the implied tool (a cup's rim, a spoon's bowl, a
 * brush's head, a phone's face) stated in the hand's axes as shares of the
 * hand's length, or a bare palm, so the task is performed with no prop and the
 * hand stands where the tool would put it. A grooming task repeats its stroke
 * at the face (rub kinds); eating brings the head forward to meet the spoon
 * (van der Kamp and Steenbergen 1999), drinking tips the head back only once
 * the vessel is at the lips, in the drinking phase that follows the transport
 * (Alt Murphy et al. 2011), and reading holds the sheet 36.2 cm from the eyes
 * (Bababekova et al. 2011, the mean for text) where the hanging arm's hand
 * meets that distance. While walking, the sheet follows the preferred
 * head-relative gaze and viewing distance measured for walking readers
 * (doi:10.1007/s00221-021-06267-6, Table 1). The head flexes by Lee et al.
 * 2015's measured 35 degrees and the eyes taking the rest of the line of sight
 * up to their range (`handToFaceSheet`). Tool lengths, the other head shares
 * and the sip's extension have no located measurement.
 *
 * Events: the phrase instants, with `atMouth` (or `atEar`, `atFace`, `atSheet`)
 * at `ready` and `taskEnd` at `strokeEnd`. The back transport may be cut into a
 * put-down or standing from `relax`.
 *
 * With `prop`, the task is performed with the prop the hand already holds (a
 * glass a `pickUp` took): the prop's own point, a vessel's `lip` or a phone's
 * `screen`, replaces the implied tool (`HumanHeld`), the fingers keep their
 * grip, and the hand holds the prop through the task and after it. A prop that
 * is not in the hand is refused. With the `grasp` the prop was taken up by for
 * its use, the hand holds it at the face as that grasp presents it there
 * (`HumanHeldUse`), so the task asks the wrist only what the grip was chosen
 * for; with `other` as well, the other hand takes the prop's other handle where
 * the first carries it, as a camera is held in both hands.
 */
export const handToFace = {
  name: handToFaceName,
  interrupts: handToFaceInterrupts,
  overlay: handToFaceOverlay,
  ROWS: HAND_TO_FACE_ROWS,
  turnResolution: handToFaceTurnResolution,
  plan: handToFacePlan,
};
