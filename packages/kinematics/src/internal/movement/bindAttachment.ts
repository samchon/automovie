import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerRequest,
  IAutoMovieMotionMovementDrawn,
  IAutoMovieMotionMovementMate,
  IAutoMovieMotionOccurrence,
  IAutoMovieMotionMovementOutput as Output,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { retainedPropsOf } from "../performance/retainedProps";
import { rigsOf } from "../performance/retainedRigs";
import { stageSheath } from "../performance/stageSheath";
import { wearerSeat } from "../performance/wearerSeat";
import { movementFinding } from "./movementFinding";
import { prepareDrawn } from "./prepareDrawn";
import { solveMovement } from "./solveMovement";

/** Bind named participants in their performance or a load to its leader's last body. */
export function bindAttachment(
  request: IAutoMovieCompilerRequest,
  occurrence: IAutoMovieMotionOccurrence,
  movement: Context.IData<IAutoMovieMotionMovementDrawn | IAutoMovieMotionMovementMate>,
  readPerformance?: (demand?: Reader.IRequest) => Reader | undefined,
): Output {
  function refuse(axis: string, value: unknown, reason: string): Output {
    return {
      type: "movement",
      occurrence,
      value: {
        success: false,
        value: null,
        errors: [movementFinding(occurrence, axis, value, reason)],
      },
    };
  }
  if (movement.type === "mate") {
    const seat = movement.seat;
    const performance = readPerformance?.(
      seat.type === "hip"
        ? { performers: [seat.wearer], shapes: [seat.wearer] }
        : seat.type === "segment"
          ? {
              performers: [seat.wearer],
              frames: [
                { performer: seat.wearer, type: "joint", path: [seat.bone] },
              ],
              measures: [
                {
                  subject: seat.wearer,
                  names: seat.bone === "head"
                    ? ["stature"]
                    : seat.bone === "leftHand" || seat.bone === "rightHand"
                      ? ["hand"]
                      : [],
                },
              ],
            }
          : undefined,
    );
    if (!performance)
      return refuse("seat", seat.type, "A mate needs a performance with the named participants.");
    const props = retainedPropsOf(performance);
    if (seat.type === "socket") {
      let staged = props?.sheaths?.get(seat.blade);
      const pair = props?.declarations.find(
        (item) => item.id === seat.blade,
      )?.mate;
      if (!pair) {
        const blade = props?.participants?.get(seat.blade);
        const carrier = props?.participants?.get(seat.carrier);
        if (!blade || !carrier || blade === carrier || blade.held || blade.mounted || blade.worn || blade.fixed ||
          props?.declarations.some(({ mate }) => mate?.type === "socket" && mate.carrier === seat.carrier))
          return refuse("seat.blade", seat.blade, "The socket needs a free blade and a distinct unoccupied carrier.");
        staged = stageSheath(carrier, blade, seat) ?? undefined;
      } else if (pair.type !== "socket" || pair.carrier !== seat.carrier ||
        pair.mouth !== seat.mouth || pair.tip !== seat.tip || pair.handle !== seat.handle ||
        pair.clearance !== seat.clearance)
        return refuse("seat.blade", seat.blade, "The performance has no matching staged blade.");
      const frame = staged?.carrier.affordances?.find(
        (site) => site.id === staged?.sheath.seat,
      )?.frame;
      if (!staged || !frame)
        return refuse("seat.blade", seat.blade, "The blade cannot be seated in this carrier.");
      return {
        type: "movement",
        occurrence,
        value: {
          success: true,
          value: {
            bodies: [],
            seat: structuredClone({
              position: frame.translation,
              rotation: frame.rotation,
            }),
            sheath: staged,
          },
        },
      };
    }
    const rig = rigsOf(performance)?.get(seat.wearer);
    if (!rig)
      return refuse("seat.wearer", seat.wearer, "The wearer needs a prepared rig.");
    if (seat.type === "contact") {
      const owners = props?.declarations.filter(({ mate }) => mate?.type === "contact" &&
        mate.wearer === seat.wearer && mate.bone === seat.bone && mate.region === seat.region && mate.site === seat.site &&
        mate.offset.position.x === seat.offset.position.x && mate.offset.position.y === seat.offset.position.y &&
        mate.offset.position.z === seat.offset.position.z && mate.offset.rotation.x === seat.offset.rotation.x &&
        mate.offset.rotation.y === seat.offset.rotation.y && mate.offset.rotation.z === seat.offset.rotation.z &&
        mate.offset.rotation.w === seat.offset.rotation.w);
      const contact = owners?.length === 1 && performance.custody.find((row) =>
        row.prop === owners[0]!.id && row.carrier === seat.wearer && row.bone === seat.bone);
      if (!contact)
        return refuse("seat.site", seat.site, "The contact needs one seated prop.");
      return {
        type: "movement",
        occurrence,
        value: {
          success: true,
          value: { bodies: [], seat: structuredClone(contact.frame) },
        },
      };
    }
    const frame = wearerSeat(rig, seat);
    if (!frame)
      return refuse("seat", seat.type, "The wearer lacks the required measurements or seat geometry.");
    return {
      type: "movement",
      occurrence,
      value: { success: true, value: { bodies: [], seat: frame } },
    };
  }
  const source = solveMovement(
    request,
    { ...occurrence, path: [...occurrence.path, "leader"] },
    movement.leader,
    readPerformance,
  );
  if (!source.value.success) return { ...source, occurrence };
  const result = source.value.value;
  const leader = result.bodies.at(-1);
  if (!leader)
    return refuse("leader", movement.leader.type, "The leader must supply a body.");
  const { id, target, scope } = movement.model;
  const model = request.model.product(
    { id, target, scope },
    { type: "entity" },
  );
  if (!model.success) return { type: "movement", occurrence, value: { success: false, value: result,
    errors: model.errors.map((error) => movementFinding(occurrence, "model", error.value, error.reason, "parameter", error)) } };
  if (!model.value)
    return refuse("model", id, "A drawn load needs an entity rig.");
  try {
    const load = prepareDrawn(movement, leader, model.value);
    return {
      type: "movement",
      occurrence,
      value: {
        success: true,
        value: { ...result, bodies: [...result.bodies, load] },
      },
    };
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    return {
      type: "movement",
      occurrence,
      value: {
        success: false,
        value: result,
        errors: [movementFinding(occurrence, "drawn", id, error.message)],
      },
    };
  }
}
