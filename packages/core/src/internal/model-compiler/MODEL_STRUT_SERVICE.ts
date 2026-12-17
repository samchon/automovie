import type {
  IAutoMovieModelShapeStrut,
  IAutoMovieVector3,
} from "@automovie/interface";

import { addScaled } from "../vectors/vector3/addScaled";
import { length } from "../vectors/vector3/length";
import { normalize } from "../vectors/vector3/normalize";
import { subtract } from "../vectors/vector3/subtract";
import type { IModelContext } from "./IModelContext";
import type { IModelLaidService } from "./IModelLaidService";
import type { IModelMember } from "./IModelMember";
import { bendModelBar } from "./bends/bendModelBar";
import { layModelBar } from "./layModelBar";
import { placeModelAnchor } from "./placeModelAnchor";
import { solveModelRadius } from "./properties/solveModelRadius";
import type { IModelRod } from "./shapes/createModelRod";
import { rimModelBar } from "./shapes/rimModelBar";

/** Builds a `strut`. */
export const MODEL_STRUT_SERVICE: IModelLaidService<IAutoMovieModelShapeStrut> =
  {
    reads: (shape: IAutoMovieModelShapeStrut): IModelLaidService.IReads => ({
      anchors: [shape.from, shape.to],
      parts: [
        ...(typeof shape.radius === "object" ? (shape.radius.after ?? []) : []),
        ...(shape.clear?.parts ?? []),
      ],
    }),
    lay: (
      context: IModelContext,
      member: IModelMember,
      shape: IAutoMovieModelShapeStrut,
    ): IModelLaidService.ILaid => {
      const from: IAutoMovieVector3 = placeModelAnchor(
        context,
        shape.from,
      ).position;
      const stated: IAutoMovieVector3 = placeModelAnchor(
        context,
        shape.to,
      ).position;
      const factor: number | undefined = context.scales.get(member.id);
      const to: IAutoMovieVector3 =
        factor === undefined
          ? stated
          : addScaled(from, subtract(stated, from), factor);
      const { radius, length: radii, section, round } = shape;
      if (typeof radius === "object" && round === true)
        throw new Error("a bar with round ends states its radius in metres");
      if (radii !== undefined) {
        if (radius === undefined || shape.rim !== undefined || !(radii.radii > 0))
          throw new Error(
            "only a round bar without a rim takes its length in radii above 0",
          );
        const solved: number = solveModelRadius(context, member, radius, radii);
        return bendModelBar(
          context,
          member.id,
          { radius: solved, round },
          layModelBar(from, extend(from, to, solved * radii.radii), {
            radius: solved,
            round,
          }),
        );
      }
      const rod: IModelRod = {
        radius:
          radius === undefined
            ? undefined
            : solveModelRadius(
                context,
                member,
                radius,
                length(subtract(to, from)),
              ),
        section,
        round,
      };
      return bendModelBar(
        context,
        member.id,
        rod,
        layModelBar(
          shape.rim === "from" ? rimModelBar(to, from, shape) : from,
          shape.rim === "to" ? rimModelBar(from, to, shape) : to,
          rod,
        ),
      );
    },
  };

/** The point at a distance from one point toward another. */
function extend(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  distance: number,
): IAutoMovieVector3 {
  return addScaled(from, normalize(subtract(to, from)), distance);
}
