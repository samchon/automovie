import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeOx } from "../AutoMovieArchetypeOx";
import type { AutoMovieArchetypeQuadrupedBody } from "../AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedEquipment } from "../AutoMovieArchetypeQuadrupedEquipment";
import { AutoMovieArchetypeQuadrupedHeadAttachment } from "../AutoMovieArchetypeQuadrupedHeadAttachment";
import { OxRecipe } from "../internal/OxRecipe";
import { createCohortQuadruped } from "../quadruped/createCohortQuadruped";
import { buildOxBody } from "./buildOxBody";
import { OX_BODY_MEASURES } from "./constants/OX_BODY_MEASURES";

/*
 * A coarse Kathani working-ox reference with horns and authored equipment,
 * declaring the roper's targets: `head` at the poll, `horns` between the horns'
 * bases and `hind` between the hocks.
 * Parameter params: Authored whole-model kilograms, optional lead and yoke/pack
 * dimensions.
 * Parameter seed: Independent construction seed and declared timing-spread
 * coordinate.
 * Returns: The shared quadruped model; mass/foot coefficients are not inferred.
 * For invalid mass, tempo or equipment
 * dimensions.
 */
export function createOx(
  params: AutoMovieArchetypeOx.IParams,
  seed?: number,
): AutoMovieArchetype<
  createCohortQuadruped.Affordance,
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
    ): createCohortQuadruped.Addition => {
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
          createCohortQuadruped.Affordance,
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
            AutoMovieEngineVector3.lerp(bases[0]!, bases[1]!, 0.5),
          ),
          extent: null,
          width: AutoMovieEngineVector3.distance(bases[0]!, bases[1]!),
        });
        builder.affordance({
          id: "hind",
          kind: "surface",
          direction: "normal",
          frame: AutoMovieArchetypeFrame.upright(
            AutoMovieEngineVector3.lerp(
              rig.limbs.leftHind[2]!,
              rig.limbs.rightHind[2]!,
              0.5,
            ),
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
