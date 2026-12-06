import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import { readXpbdWorldArm } from "../xpbd-world/readXpbdWorldArm";
import type { IAutoMovieXpbdContactRow } from "./IAutoMovieXpbdContactRow";
import { prepareCorrectXpbdContactRow } from "./prepareCorrectXpbdContactRow";
import { preparePairXpbdContactRow } from "./preparePairXpbdContactRow";
import { add as addVector3 } from "../vectors/vector3/add";
import { addScaled as addScaledVector3 } from "../vectors/vector3/addScaled";
import { dot as dotVector3 } from "../vectors/vector3/dot";
import { length as lengthVector3 } from "../vectors/vector3/length";
import { mean as meanVector3 } from "../vectors/vector3/mean";
import { scale as scaleVector3 } from "../vectors/vector3/scale";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";
import { applyXpbdPositionPair } from "../xpbd-dynamics/applyXpbdPositionPair";
import { previousSolveXpbdContactPositions } from "./previousSolveXpbdContactPositions";
import { twistSolveXpbdContactPositions } from "./twistSolveXpbdContactPositions";

/**
 * One position pass over the contacts.
 * @param h The substep, seconds.
 * @param allowed The depth left uncorrected, metres.
 * @param frequency The contact spring's natural frequency, hertz.
 * @returns One pass over the step's contacts, sensors skipped, with the
 * pass's articulated response (`prepareRespondXpbdArticulation`): a jointed
 * body's correction moves its whole tree along its joints' free axes; each
 * body alone when absent.
 */
export function prepareSolveXpbdContactPositions(
  h: number,
  allowed: number,
  frequency: number,
): (
  patches: AutoMovieEngineXpbdWorld.IPatches,
  trees?: AutoMovieEngineXpbdWorld.IArticulationResponder,
) => void {
  const correct: ReturnType<typeof prepareCorrectXpbdContactRow> =
    prepareCorrectXpbdContactRow(2 * Math.PI * frequency, h);
  return (patches, trees) => {
    for (const patch of patches) {
      for (const contact of patch) {
        const first: AutoMovieEngineXpbdBody = contact.a.body;
        const second: AutoMovieEngineXpbdBody = contact.b.body;
        const armA: IAutoMovieVector3 = readXpbdWorldArm(
          first,
          contact.localA,
        );
        const armB: IAutoMovieVector3 = readXpbdWorldArm(
          second,
          contact.localB,
        );
        const depth: number = -dotVector3(
          subtractVector3(
            addVector3(second.center, armB),
            addVector3(first.center, armA),
          ),
          contact.normal,
        );
        contact.separation = -depth;
        if (depth <= allowed && contact.normalLambda <= 0) continue;
        const away: IAutoMovieVector3 = scaleVector3(
          contact.normal,
          -1,
        );
        contact.normalLambda += correct(
          trees,
          first,
          second,
          away,
          depth - allowed,
          armA,
          armB,
          contact.normalLambda,
        );
      }

      // Static friction acts on the patch as a whole, at its centroid with
      // the patch's normal multiplier (patch friction): it undoes the
      // centroid's tangential slip of the substep while the accumulated
      // tangential multiplier stays inside the cone mu * sum(lambda_n).
      const head: AutoMovieEngineXpbdWorld.IContact = patch[0]!;
      const pressed: number = patch.reduce(
        (sum: number, contact: AutoMovieEngineXpbdWorld.IContact): number =>
          sum + contact.normalLambda,
        0,
      );
      if (pressed <= 0) continue;
      const first: AutoMovieEngineXpbdBody = head.a.body;
      const second: AutoMovieEngineXpbdBody = head.b.body;
      const localA: IAutoMovieVector3 = meanVector3(
        patch.map(
          (contact: AutoMovieEngineXpbdWorld.IContact): IAutoMovieVector3 =>
            contact.localA,
        ),
      );
      const localB: IAutoMovieVector3 = meanVector3(
        patch.map(
          (contact: AutoMovieEngineXpbdWorld.IContact): IAutoMovieVector3 =>
            contact.localB,
        ),
      );
      const armA: IAutoMovieVector3 = readXpbdWorldArm(
        first,
        localA,
      );
      const armB: IAutoMovieVector3 = readXpbdWorldArm(
        second,
        localB,
      );

      const slip: IAutoMovieVector3 = subtractVector3(
        subtractVector3(
          addVector3(first.center, armA),
          previousSolveXpbdContactPositions(first, localA),
        ),
        subtractVector3(
          addVector3(second.center, armB),
          previousSolveXpbdContactPositions(second, localB),
        ),
      );
      const tangent: IAutoMovieVector3 = subtractVector3(
        slip,
        scaleVector3(
          head.normal,
          dotVector3(slip, head.normal),
        ),
      );
      const length: number = lengthVector3(tangent);
      if (length > 0) {
        const back: IAutoMovieVector3 = {
          x: -tangent.x / length,
          y: -tangent.y / length,
          z: -tangent.z / length,
        };
        const bound: number = head.friction * pressed;
        const read: () => IAutoMovieXpbdContactRow = preparePairXpbdContactRow(
          trees,
          first,
          second,
          back,
          armA,
          armB,
        );
        for (;;) {
          const along: IAutoMovieXpbdContactRow = read();
          if (along.weight <= 0) break;
          const wanted: IAutoMovieVector3 = addVector3(
            head.tangentLambda,
            scaleVector3(back, length / along.weight),
          );
          const size: number = lengthVector3(wanted);
          const next: IAutoMovieVector3 =
            size > bound
              ? scaleVector3(wanted, bound / size)
              : wanted;
          const step: IAutoMovieVector3 = subtractVector3(
            next,
            head.tangentLambda,
          );
          // The step along the slip moves the pair as the slip's own row; a
          // part of it off the slip (the cone's projection keeps it along
          // `back` here) moves them rigidly, as before.
          const amount: number = dotVector3(step, back);
          if (along.limit(amount)) continue;
          head.tangentLambda = next;
          along.apply(amount);
          const rest: IAutoMovieVector3 = addScaledVector3(
            step,
            back,
            -amount,
          );
          if (lengthVector3(rest) > 0)
            applyXpbdPositionPair(first, second, rest, armA, armB);
          break;
        }
      }

      // Static torsional friction on the patch: it undoes the pair's relative
      // turn about the normal this substep while the accumulated torsional
      // multiplier stays inside the patch's Coulomb limit mu r sum(lambda_n),
      // a zero-compliance XPBD row as the patch friction is.
      if (head.twistRadius > 0)
        twistSolveXpbdContactPositions(
          trees,
          head,
          armA,
          armB,
          head.friction * head.twistRadius * pressed,
        );
    }
  };
}
