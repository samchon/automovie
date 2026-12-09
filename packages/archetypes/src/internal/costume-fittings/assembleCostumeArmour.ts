import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieTransform,
} from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeArmour } from "../../weapons/AutoMovieArchetypeArmour";
import type { AssembleCostumeArmourModel } from "./AssembleCostumeArmourModel";
import type { AssembleCostumeArmourSlot } from "./AssembleCostumeArmourSlot";
import { COSTUME_ARMOUR_PIECES } from "./COSTUME_ARMOUR_PIECES";
import { COSTUME_ARMOUR_SLOTS } from "./COSTUME_ARMOUR_SLOTS";
import type { IAssembleCostumeArmourParams } from "./IAssembleCostumeArmourParams";
import type { IAssembleCostumeArmourPiece } from "./IAssembleCostumeArmourPiece";
import { fittedCostumeArmour } from "./fittedCostumeArmour";
import { invertCostumeArmour } from "./invertCostumeArmour";
import { refuseCostumeArmour } from "./refuseCostumeArmour";
import { restFrameCostumeArmour } from "./restFrameCostumeArmour";
import { rigidCostumeArmour } from "./rigidCostumeArmour";
import { segmentCostumeArmour } from "./segmentCostumeArmour";

/**
 * Bind separate digital costume pieces to one performer's named bones.
 *
 * Each piece remains its own model. Its `wear` socket, the centre of the body
 * part it covers, is placed on that part's centre on the wearer's T-pose rest
 * with `+Y` up the segment and `+Z` toward the body's front. The binding is
 * that placement expressed in the slot bone's rest frame, so the piece rides
 * the bone through every pose:
 *
 * - A forearm or shank piece centres between the slot joint and the next joint
 *   down the limb (elbow and wrist, knee and ankle), `+Y` toward the upper
 *   joint;
 * - A gauntlet centres half the measured hand length from the wrist toward the
 *   middle finger's base, `+Y` toward the wrist; its fingers and its thumb,
 *   each its own model (`IRecord.segments`), ride the middle finger's and the
 *   thumb's proximal bones, so they close with the hand;
 * - A helmet centres midway between the head joint and the vertex at stature;
 * - A cuirass or mail shirt hangs from the shoulder height, its centre half its
 *   shell's height below it, over the chest joint.
 *
 * @param params The performer id and body, and up to one distinct costume
 *   model per slot.
 * @returns The models and their initial worn bindings for the scene.
 * @throws {AutoMovieArchetypeRefusal} For a mismatched slot, reused model id,
 *   missing piece, a piece not fitted to the wearer's measure or a body
 *   without the slot's joints.
 */
export function assembleCostumeArmour(
  params: IAssembleCostumeArmourParams,
): readonly IAssembleCostumeArmourPiece[] {
  if (params.subject.trim().length === 0)
    throw refuseCostumeArmour(
      "subject",
      params.subject,
      "name the performer who wears the costume",
    );
  const entries: [string, AssembleCostumeArmourModel][] = Object.entries(
    params.pieces,
  );
  if (entries.length === 0)
    throw refuseCostumeArmour("pieces", "empty", "supply at least one costume piece");

  const ids: Set<string> = new Set();
  return entries.flatMap(([name, model]): IAssembleCostumeArmourPiece[] => {
    // Object.entries widens the record's Slot keys to strings; each is a slot.
    const bone: AssembleCostumeArmourSlot = COSTUME_ARMOUR_SLOTS.find(
      (slot: AssembleCostumeArmourSlot): boolean => slot === name,
    )!;
    const kind: AutoMovieArchetypeArmour.Kind | undefined = COSTUME_ARMOUR_PIECES[
      bone
    ].find((piece: AutoMovieArchetypeArmour.Kind): boolean => piece === model.name);
    if (model.archetype !== "armour" || kind === undefined)
      throw refuseCostumeArmour(
        "slot",
        bone,
        "supply a generated costume piece for this bone",
      );
    const record: AutoMovieArchetypeArmour.IRecord = fittedCostumeArmour(
      kind,
      model,
      params.body.measure,
    );
    const wear: IAutoMovieAffordance = model.affordance("wear");
    const covered: IAutoMovieTransform = segmentCostumeArmour(bone, params.body, record);
    // A piece split by bones is worn as its segments, each on its own bone.
    const segments: readonly AutoMovieArchetypeArmour.ISegment[] =
      record.segments.length === 0 ? [{ bone: null, model }] : record.segments;
    return segments.map(
      (segment: AutoMovieArchetypeArmour.ISegment): IAssembleCostumeArmourPiece => {
        const id: string = segment.model.id;
        if (ids.has(id) || id === params.subject)
          throw refuseCostumeArmour(
            "id",
            id,
            "give every piece and its performer a distinct scene id",
          );
        ids.add(id);
        const side: AutoMovieHumanSide = bone.startsWith("left") ? "left" : "right";
        const rides: AutoMovieHumanoidBone =
          segment.bone === null ? bone : `${side}${segment.bone}`;
        const frame: IAutoMovieTransform = restFrameCostumeArmour(params.body, rides);
        return {
          model: segment.model,
          worn: {
            subject: params.subject,
            bone: rides,
            offset: rigidCostumeArmour(
              AutoMovieArchetypeFrame.compose(
                AutoMovieArchetypeFrame.compose(invertCostumeArmour(frame), covered),
                invertCostumeArmour(wear.frame),
              ),
            ),
          },
        };
      },
    );
  });
}
