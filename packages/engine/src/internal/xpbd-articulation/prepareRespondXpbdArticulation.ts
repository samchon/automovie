import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import type { IRespondXpbdArticulationPrepared } from "./IRespondXpbdArticulationPrepared";
import type { IRespondXpbdArticulationTouched } from "./IRespondXpbdArticulationTouched";
import type { RespondXpbdArticulationFactor } from "./RespondXpbdArticulationFactor";
import { buildRespondXpbdArticulation } from "./buildRespondXpbdArticulation";
import { prepareRespondXpbdArticulationRespond } from "./prepareRespondXpbdArticulationRespond";
import { prepareXpbdArticulationFactor } from "./prepareXpbdArticulationFactor";

/**
 * The articulated response of the trees a pass's contacts touch to positional
 * impulses (Kokkevis 2004, "Practical physics for articulated characters", Game
 * Developers Conference; Featherstone 2008, section 7.5): a contact's
 * correction on a jointed body moves its whole tree along the joints' free
 * axes, as the joints' impulses carry it, instead of moving the one body off
 * its joints. Each touched tree is built and factored once per position pass at
 * `h = 0` (an instant's impulse: no motor damps it). A correction that would
 * carry a free axis's coordinate onto or past one of its bounds
 * (`reachesXpbdJointBound`) holds that axis as prescribed motion
 * (`IAxis.locked`, Featherstone 2008, section 7.3) and its tree is factored
 * again before the correction is solved again
 * (`AutoMovieEngineXpbdWorld.IPointResponse.limit`), so a contact never carries a joint
 * past its limit; an axis once held stays held for the pass. The move is taken
 * in joint space: the root by its change and every other body placed from its
 * parent by the joint transform at the moved coordinates (`place`).
 * @returns The responder for one position pass over the current forest and its
 * contacts; only the trees they touch are prepared.
 */
export function prepareRespondXpbdArticulation(): (
  kept: AutoMovieEngineXpbdArticulation.IForest,
  contacts: readonly AutoMovieEngineXpbdWorld.IContact[],
) => AutoMovieEngineXpbdWorld.IArticulationResponder {
  // An instant's impulse: no motor damps it.
  const factor: RespondXpbdArticulationFactor = prepareXpbdArticulationFactor(
    0,
  );
  return (kept, contacts) => {
    // Each tree a contact touches, prepared once for the pass, and the touched
    // tree of each body, by its handle.
    const touched: IRespondXpbdArticulationTouched[] = [];
    const owners: (number | undefined)[] = [];
    for (const contact of contacts)
      for (const body of [contact.a.body, contact.b.body]) {
        const top: AutoMovieEngineXpbdArticulation.INode | undefined =
          kept.rootsByHandle[body.handle];
        if (top === undefined || !body.dynamic) continue;
        if (owners[top.body.handle] !== undefined) continue;
        const prepared: IRespondXpbdArticulationPrepared | null = buildRespondXpbdArticulation(
          top,
          factor,
        );
        owners[top.body.handle] = touched.length;
        for (const { body: member } of prepared?.tree.states ?? [])
          owners[member.handle] = touched.length;
        touched.push({ prepared });
      }
    return {
      has: (body): boolean =>
        body.dynamic &&
        owners[body.handle] !== undefined &&
        touched[owners[body.handle]!]!.prepared !== null,
      respond: prepareRespondXpbdArticulationRespond(factor, touched, owners),
    };
  };
}
