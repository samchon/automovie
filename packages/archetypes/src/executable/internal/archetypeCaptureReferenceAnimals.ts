import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetypeCamel } from "../../animals/AutoMovieArchetypeCamel";
import { AutoMovieArchetypeDeer } from "../../animals/AutoMovieArchetypeDeer";
import { AutoMovieArchetypeOx } from "../../animals/AutoMovieArchetypeOx";
import { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";
import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedEquipment } from "../../animals/AutoMovieArchetypeQuadrupedEquipment";
import type { AutoMovieArchetypeQuadrupedLead } from "../../animals/AutoMovieArchetypeQuadrupedLead";
import { AutoMovieArchetypeQuadrupedLocomotion } from "../../animals/AutoMovieArchetypeQuadrupedLocomotion";
import { buildCamelBody } from "../../internal/quadruped-anatomy/buildCamelBody";
import { buildDeerBody } from "../../internal/quadruped-anatomy/buildDeerBody";
import { buildOxBody } from "../../internal/quadruped-anatomy/buildOxBody";
import type { IArchetypeCaptureSubject } from "./capture-subjects/IArchetypeCaptureSubject";
import { createMovingArchetypeCaptureSubject } from "./capture-subjects/createMovingArchetypeCaptureSubject";
import { createStillArchetypeCaptureSubject } from "./capture-subjects/createStillArchetypeCaptureSubject";

/**
 * Reference species, equipment and authored faster-gait consumers.
 *
 * @returns Bare and combined-equipment subjects, their walks and explicitly
 *   authored faster rides.
 */
export function archetypeCaptureReferenceAnimals(): Readonly<
  Record<string, IArchetypeCaptureSubject>
> {
  const ox: ReturnType<typeof AutoMovieArchetypeOx.create> = AutoMovieArchetypeOx.create(
    AutoMovieArchetypeOx.REFERENCE,
    73,
  );
  const camel: ReturnType<typeof AutoMovieArchetypeCamel.create> = AutoMovieArchetypeCamel.create(
    AutoMovieArchetypeCamel.REFERENCE,
    73,
  );
  const deer: ReturnType<typeof AutoMovieArchetypeDeer.create> = AutoMovieArchetypeDeer.create(
    AutoMovieArchetypeDeer.REFERENCE,
    73,
  );
  const oxRig: AutoMovieArchetypeQuadrupedBody.IRig =
    AutoMovieArchetypeQuadrupedBody.rig(buildOxBody(), ox.dimensions);
  const camelRig: AutoMovieArchetypeQuadrupedBody.IRig =
    AutoMovieArchetypeQuadrupedBody.rig(buildCamelBody(), camel.dimensions);
  const neckLength: number = AutoMovieEngineVector3.length(
    AutoMovieEngineVector3.subtract(oxRig.poll, oxRig.neck),
  );

  // Explicit gallery dimensions derived from the rest landmarks, not maker or population data.
  const beam: number = oxRig.neckRadius / 8;
  const equippedOx: ReturnType<typeof AutoMovieArchetypeOx.create> = AutoMovieArchetypeOx.create(
    {
      ...AutoMovieArchetypeOx.REFERENCE,
      lead: lead(oxRig),
      equipment: {
        pack: pack(oxRig),
        yoke: {
          width: 4 * oxRig.neckRadius,
          radius: beam,
          neckAt: neckLength / 2,
          clearance: beam,
          hook: {
            radius: beam / 2,
            opening: oxRig.neckRadius,
            depth: oxRig.neckRadius / 2,
          },
        },
      },
    },
    73,
  );
  const equippedCamel: ReturnType<typeof AutoMovieArchetypeCamel.create> = AutoMovieArchetypeCamel.create(
    {
      ...AutoMovieArchetypeCamel.REFERENCE,
      lead: lead(camelRig),
      equipment: { pack: pack(camelRig) },
    },
    73,
  );
  const equippedDeer: ReturnType<typeof AutoMovieArchetypeDeer.create> = AutoMovieArchetypeDeer.create(
    {
      ...AutoMovieArchetypeDeer.REFERENCE,

      // This number now declares complete authored model kilograms, rather than a measured bare/equipment sum.
      mass: deer.dimensions.mass!,
      lead: lead(
        AutoMovieArchetypeQuadrupedBody.rig(buildDeerBody(), deer.dimensions),
      ),
    },
    73,
  );
  const entries: Record<string, IArchetypeCaptureSubject> = {
    "reference-quadrupeds": createStillArchetypeCaptureSubject({
      ox,
      camel,
      deer,
    }),
    "equipped-quadrupeds": createStillArchetypeCaptureSubject({
      "yoked-packed-led-ox": equippedOx,
      "packed-led-camel": equippedCamel,
      "led-deer": equippedDeer,
    }),
  };
  for (const [name, animal, speed] of [
    ["ox", ox, 0.71],
    ["camel", camel, 1.08],
    ["deer", deer, 0.78],
  ] as const)
    entries[`ride-${name}-walk`] = createMovingArchetypeCaptureSubject(
      name,
      AutoMovieArchetypeQuadruped.ride(
        animal,
        {
          start: { x: 0, z: 0, heading: 0 },
          legs: [{ kind: "straight", length: 12 }],
          cruise: speed,
          startSpeed: speed,
          endSpeed: speed,
        },
        "walk",
      ),
      animal,
    );
  for (const [name, animal, speed] of [
    ["ox", equippedOx, 0.71],
    ["camel", equippedCamel, 1.08],
    ["deer", equippedDeer, 0.78],
  ] as const)
    entries[`ride-equipped-${name}-walk`] = createMovingArchetypeCaptureSubject(
      name,
      AutoMovieArchetypeQuadruped.ride(
        animal,
        {
          start: { x: 0, z: 0, heading: 0 },
          legs: [{ kind: "straight", length: 12 }],
          cruise: speed,
          startSpeed: speed,
          endSpeed: speed,
        },
        "walk",
      ),
      animal,
    );

  // These round authoring choices demonstrate capability, not unreported biological timing measurements.
  entries["ride-camel-pace"] = createMovingArchetypeCaptureSubject(
    "camel",
    AutoMovieArchetypeQuadruped.ride(
      camel,
      {
        start: { x: 0, z: 0, heading: 0 },
        legs: [{ kind: "straight", length: 12 }],
        cruise: 3,
        startSpeed: 3,
        endSpeed: 3,
      },
      "pace",
      AutoMovieArchetypeQuadrupedLocomotion.camel({
        pace: [{ speed: 3, stride: 1, foreStance: 0.45, hindStance: 0.45 }],
      }),
    ),
    camel,
  );
  const authoredDeer: ReturnType<
    typeof AutoMovieArchetypeQuadrupedLocomotion.deer
  > = AutoMovieArchetypeQuadrupedLocomotion.deer({
    trot: [{ speed: 2, stride: 0.6, foreStance: 0.3, hindStance: 0.3 }],
    gallop: [{ speed: 4, stride: 0.5, foreStance: 0.2, hindStance: 0.2 }],
  });
  for (const [gait, speed] of [
    ["trot", 2],
    ["gallop", 4],
  ] as const)
    entries[`ride-deer-${gait}`] = createMovingArchetypeCaptureSubject(
      "deer",
      AutoMovieArchetypeQuadruped.ride(
        deer,
        {
          start: { x: 0, z: 0, heading: 0 },
          legs: [{ kind: "straight", length: 12 }],
          cruise: speed,
          startSpeed: speed,
          endSpeed: speed,
        },
        gait,
        authoredDeer,
      ),
      deer,
    );
  return entries;
}

/*
 * Authored inspection collar/lead ratios fit the neck; they are not maker
 * dimensions.
 */
function lead(
  rig: AutoMovieArchetypeQuadrupedBody.IRig,
): AutoMovieArchetypeQuadrupedLead.IParams {
  return {
    width: AutoMovieEngineVector3.length(AutoMovieEngineVector3.subtract(rig.poll, rig.neck)) / 8,
    thickness: rig.neckRadius / 16,
    leadLength: rig.barrel.halfDepth * 2,
    leadRadius: rig.neckRadius / 32,
  };
}

/*
 * Explicit gallery pack dimensions use the free trunk span, barrel and neck
 * footprint: the pads' thickness from the barrel's half-width, their upright
 * width from its half-depth.
 */
function pack(
  rig: AutoMovieArchetypeQuadrupedBody.IRig,
): AutoMovieArchetypeQuadrupedEquipment.IPack {
  const length: number = (rig.trunk - 2 * rig.neckRadius) / 2;
  const thickness: number = rig.barrel.halfWidth / 8;
  return {
    length,
    width: rig.barrel.halfDepth / 2,
    thickness,
    railRadius: thickness / 4,
    clearance: thickness,
    hook: { radius: thickness / 8, opening: length / 4, depth: length / 8 },
  };
}
