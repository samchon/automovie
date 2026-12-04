import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import type { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { type AutoMovieArchetypeQuadrupedBody } from "./AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedEquipment } from "./AutoMovieArchetypeQuadrupedEquipment";
import { AutoMovieArchetypeQuadrupedHeadAttachment } from "./AutoMovieArchetypeQuadrupedHeadAttachment";
import { OxRecipe } from "../internal/quadruped-anatomy/OxRecipe";
import { buildOxBody } from "../internal/quadruped-anatomy/buildOxBody";
import { OX_BODY_MEASURES } from "../internal/quadruped-anatomy/OX_BODY_MEASURES";
import {
  createCohortQuadruped,
  type Affordance,
  type Addition,
  type IParams as IcreateCohortQuadrupedParams,
} from "../internal/quadruped-placement/createCohortQuadruped";

/** Public operations for Auto Movie Archetype Ox. */
export namespace AutoMovieArchetypeOx {
  /**
   * A coarse Kathani working-ox reference with horns and authored equipment,
   * declaring the roper's targets: `head` at the poll, `horns` between the
   * horns' bases and `hind` between the hocks.
   *
   * @param params Authored whole-model kilograms, optional lead and yoke/pack
   *   dimensions.
   * @param seed Independent construction seed and declared timing-spread
   *   coordinate.
   * @returns The shared quadruped model; mass/foot coefficients are not
   *   inferred.
   * @throws {AutoMovieArchetypeRefusal} For invalid mass, tempo or equipment
   *   dimensions.
   */
  export function create(
    params: AutoMovieArchetypeOx.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    Affordance,
    AutoMovieArchetypeQuadrupedBody.Dimension
  > {
    return createCohortQuadruped<"kathani-working-bullock">({
      kind: "ox",
      name: (): string => "Kathani working-ox prototype",
      names: ["kathani-working-bullock"],
      choices: ["kathani-working-bullock"],
      reference: "kathani-working-bullock",
      references: { "kathani-working-bullock": OX_BODY_MEASURES },
      body: (): AutoMovieArchetypeQuadrupedBody.IBody => buildOxBody(),
      params,
      seed,
      prepare: (
        rig: AutoMovieArchetypeQuadrupedBody.IRig,
      ): Addition => {
        const equipment:
          | ReturnType<typeof AutoMovieArchetypeQuadrupedEquipment.prepare>
          | undefined =
          params.equipment === undefined
            ? undefined
            : AutoMovieArchetypeQuadrupedEquipment.prepare(
                rig,
                params.equipment,
                "ox",
              );
        return (
          builder: AutoMovieArchetypeBuilder<
            Affordance,
            AutoMovieArchetypeQuadrupedBody.Dimension
          >,
        ): void => {
          const bases: IAutoMovieVector3[] = [];
          for (const [side, sign] of [
            ["left", 1],
            ["right", -1],
          ] as const) {
            const x: number = (sign * rig.headRadius) / 2;
            const y: number = rig.poll.y + rig.headRadius / 2;
            const hornRadius: number =
              OX_BODY_MEASURES.horn * OxRecipe.CONSTRUCTION.hornRadius;
            const horn: IAutoMovieVector3 =
              AutoMovieArchetypeQuadrupedHeadAttachment.attach(
                rig,
                { x, y, z: rig.poll.z },
                hornRadius,
              );
            bases.push(horn);
            builder.rod(
              `${side}Horn`,
              hornRadius,
              horn,
              {
                x: horn.x + sign * OX_BODY_MEASURES.horn * Math.SQRT1_2,
                y: horn.y + OX_BODY_MEASURES.horn * Math.SQRT1_2,
                z: horn.z,
              },
              { color: "#c0ac7a" },
            );
            const earRadius: number =
              OX_BODY_MEASURES.ear * OxRecipe.CONSTRUCTION.earRadius;
            const ear: IAutoMovieVector3 =
              AutoMovieArchetypeQuadrupedHeadAttachment.attach(
                rig,
                { x: sign * rig.headRadius, y: rig.poll.y, z: rig.poll.z },
                earRadius,
              );
            builder.rod(
              `${side}Ear`,
              earRadius,
              ear,
              {
                x: ear.x + sign * OX_BODY_MEASURES.ear,
                y: ear.y,
                z: ear.z,
              },
              { color: "#8a6a46" },
            );
          }
          // The roper's targets: the poll on the head's top, the horns' bases on the skull and the middle between the hocks a heel loop closes on.
          builder.affordance({
            id: "head",
            kind: "surface",
            direction: "normal",
            frame: AutoMovieArchetypeFrame.upright(rig.poll),
            extent: null,
            width: 2 * rig.headRadius,
          });
          builder.affordance({
            id: "horns",
            kind: "surface",
            direction: "normal",
            frame: AutoMovieArchetypeFrame.upright(
              AutoMovieEngineVector3.prepareLerp(bases[0]!, bases[1]!)(0.5),
            ),
            extent: null,
            width: AutoMovieEngineVector3.distance(bases[0]!, bases[1]!),
          });
          builder.affordance({
            id: "hind",
            kind: "surface",
            direction: "normal",
            frame: AutoMovieArchetypeFrame.upright(
              AutoMovieEngineVector3.prepareLerp(
                rig.limbs.leftHind[2]!,
                rig.limbs.rightHind[2]!,
              )(0.5),
            ),
            extent: null,
            width: AutoMovieEngineVector3.distance(
              rig.limbs.leftHind[2]!,
              rig.limbs.rightHind[2]!,
            ),
          });
          equipment?.emit(builder);
        };
      },
    });
  }

  /**
   * Authored gallery/test mass only, not a measured Kathani weight or a
   * constructor default.
   */
  export const REFERENCE: Readonly<Pick<IParams, "mass">> = { mass: 300 };

  /**
   * Positive total mass is authored; no live weight was read for the source
   * cohort.
   */
  export interface IParams extends IcreateCohortQuadrupedParams {
    /** Required authored complete kilograms; no working-ox mass was measured. */
    mass: number;

    /** Yoke or pack, each with its explicitly authored physical dimensions. */
    equipment?: AutoMovieArchetypeQuadrupedEquipment.IParams;
  }

  /**
   * Radius/length ratios of coarse identifying rods; not anatomical
   * measurements.
   */
  export const CONSTRUCTION: Readonly<IConstruction> = OxRecipe.CONSTRUCTION;

  /**
   * The coarse horn and ear rods' proportions, the shape of `CONSTRUCTION`; not
   * anatomical measurements.
   */
  export interface IConstruction {
    /** Each horn rod's radius over its length, a ratio. */
    hornRadius: number;

    /** Each ear rod's radius over its length, a ratio. */
    earRadius: number;
  }
}
