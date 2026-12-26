import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieVector3,
} from "@automovie/interface";

import { holdsAt } from "../staged-motion/holdsAt";
import type { IMeasureContext } from "./IMeasureContext";
import type { IMovedBody } from "./IMovedBody";
import type { IRelationForce } from "./IRelationForce";
import { anchorFrame } from "./anchorFrame";
import { composePlaces } from "./composePlaces";
import { frameParts } from "./frameParts";
import { nameStatement } from "./nameStatement";
import type { prepareBearingMeasure } from "./prepareBearingMeasure";
import { prepareLoads } from "./prepareLoads";
import { sameAddress } from "./sameAddress";

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Read every relation that joins one body at a second, with its force on demand.
 *
 * @param read Gives the links of a body at that second and side.
 * @returns What is missing where a frame of such a relation is carried by no single link.
 */
export function readRelationForces(
  context: IMeasureContext,
  read: (body: number) => IMovedBody,
  second: number,
  side: AutoMovieCompilerSide,
  body: number,
  measure?: ReturnType<typeof prepareBearingMeasure>,
): readonly IRelationForce[] | string {
  const loadOf = prepareLoads(context, second, side, measure);
  const placeOf = (
    { body: owner, link, transform }: IAutoMovieResolvedFrameFixed,
  ): IAutoMovieVector3 =>
    (owner < 0
      ? transform
      : composePlaces(read(owner).links[link]!, transform)).position;
  const found: IRelationForce[] = [];
  for (const relation of context.motion.relations) {
    if (!holdsAt(relation.interval, second, side)) continue;
    const joined: boolean = [relation.a, relation.b].flatMap(frameParts).some(
      (part) => part.type !== "derived" && part.body === body,
    );
    if (!joined) continue;
    const [a, b]: readonly (IAutoMovieResolvedFrameFixed | null)[] = [
      anchorFrame(relation.a),
      anchorFrame(relation.b),
    ];
    if (!a || !b)
      return `the link that carries a frame of relation ${nameStatement(relation.statement)}`;
    const place: IAutoMovieVector3 = placeOf(b);
    found.push({
      relation,
      a,
      b,
      place,
      pass: () => {
        const load = loadOf(
          context.staging.statements.findIndex(({ address }) =>
            sameAddress(address, relation.statement),
          ),
        );
        if (load === null) return { force: NONE, moment: NONE, point: place };
        return "type" in load ? null : load;
      },
    });
  }
  return found;
}
