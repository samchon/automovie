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
import { formModelBend } from "./bends/formModelBend";
import { formModelBar } from "./formModelBar";
import { layModelBar } from "./layModelBar";
import { endModelBar } from "./endModelBar";
import { solveModelRadius } from "./properties/solveModelRadius";
import { reuseModelForm } from "./reuseModelForm";
import type { IModelRod } from "./shapes/IModelRod";
import { MODEL_SHORTEST_BAR } from "./shapes/MODEL_SHORTEST_BAR";
import { rimModelBar } from "./shapes/rimModelBar";

/** Builds a `strut`. */
export const MODEL_STRUT_SERVICE: IModelLaidService<IAutoMovieModelShapeStrut> =
  {
    reads: (shape: IAutoMovieModelShapeStrut): IModelLaidService.IReads => ({
      anchors: [shape.from, shape.to],
      parts: shape.clear?.parts ?? [],
      // A weight's rest reads the named parts' volumes and masses only.
      forms: typeof shape.radius === "object" ? (shape.radius.after ?? []) : [],
    }),
    leaves: (
      context: IModelContext,
      member: IModelMember,
      shape: IAutoMovieModelShapeStrut,
    ): boolean => {
      if (shape.vanish !== true) return false;
      if (
        typeof shape.radius === "object" ||
        [shape.length, shape.rim, shape.scale, shape.clear].some(
          (field): boolean => field !== undefined,
        )
      )
        throw new Error(
          "a bar left out where its anchors meet states a radius in metres or a section, and no length, rim, scale or clear",
        );
      const [from, to]: readonly [IAutoMovieVector3, IAutoMovieVector3] =
        endModelBar(context, member.id, shape);
      return !(length(subtract(to, from)) >= MODEL_SHORTEST_BAR);
    },
    lay: (
      context: IModelContext,
      member: IModelMember,
      shape: IAutoMovieModelShapeStrut,
    ): IModelLaidService.ILaid => {
      const [from, to]: readonly [IAutoMovieVector3, IAutoMovieVector3] =
        endModelBar(context, member.id, shape);
      const { radius, length: radii, section, round } = shape;
      if (typeof radius === "object" && round === true)
        throw new Error("a bar with round ends states its radius in metres");
      const lay = (
        endFrom: IAutoMovieVector3,
        endTo: IAutoMovieVector3,
        rod: IModelRod,
      ): IModelLaidService.ILaid =>
        layModelBar(endFrom, endTo, rod, (run: number) =>
          reuseModelForm(
            context,
            "strut",
            { shape, rod, run, bend: context.bends.get(member.id) ?? null },
            () => formModelBend(context, member.id, rod, formModelBar(rod, run)),
          ),
        );
      if (radii !== undefined) {
        if (radius === undefined || shape.rim !== undefined || !(radii.radii > 0))
          throw new Error(
            "only a round bar without a rim takes its length in radii above 0",
          );
        const solved: number = solveModelRadius(context, member, radius, radii);
        const rod: IModelRod = { radius: solved, round };
        return lay(from, extend(from, to, solved * radii.radii), rod);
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
      return lay(
        shape.rim === "from" ? rimModelBar(to, from, shape) : from,
        shape.rim === "to" ? rimModelBar(from, to, shape) : to,
        rod,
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
