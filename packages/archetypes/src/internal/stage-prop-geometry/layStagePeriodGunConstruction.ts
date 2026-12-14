import { AutoMovieCoreVector3 } from "@automovie/core";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { IStagePeriodGunConstructionProfile } from "./IStagePeriodGunConstructionProfile";
import type { StagePeriodGunConstructionContact } from "./StagePeriodGunConstructionContact";
import type { StagePeriodGunConstructionDimension } from "./StagePeriodGunConstructionDimension";

/**
 * Lay the stock, wrist, fore-stock, barrel and trigger with the shared
 * contacts.
 *
 * @param profile The silhouette's record and proportions.
 * @param id The model's scene id.
 * @returns The builder, for the caller's lock and its contacts.
 */
export function layStagePeriodGunConstruction<Id extends string>(
  profile: IStagePeriodGunConstructionProfile,
  id: string,
): AutoMovieArchetypeBuilder<StagePeriodGunConstructionContact | Id, StagePeriodGunConstructionDimension> {
  const draw: AutoMovieArchetypeDrawSession<StagePeriodGunConstructionDimension> =
    new AutoMovieArchetypeDrawSession(
      profile.name,
      { length: "m", barrel: "m", mass: "kg" },
      undefined,
    );
  draw.derive("length", profile.overall);
  draw.derive("barrel", profile.barrel);
  draw.derive("mass", profile.mass);
  const builder: AutoMovieArchetypeBuilder<StagePeriodGunConstructionContact | Id, StagePeriodGunConstructionDimension> =
    new AutoMovieArchetypeBuilder({
      id,
      name: profile.name,
      material: "wood",
      draw,
    });

  const breech: number = profile.overall - profile.barrel;
  const wrist: number = profile.pull - 0.12;
  const fore: number = breech + profile.barrel * 0.4;
  builder.box(
    "stock",
    AutoMovieCoreVector3.create(profile.width, profile.depth, wrist),
    AutoMovieCoreVector3.create(0, -profile.depth / 2 + 0.02, wrist / 2),
    { color: "#6b4a2f", density: 0.6 },
  );
  builder.rod(
    "wrist",
    0.018,
    AutoMovieCoreVector3.create(0, -0.02, wrist),
    AutoMovieCoreVector3.create(0, -0.01, breech),
    {
      color: "#6b4a2f",
    },
  );
  builder.box(
    "fore-stock",
    AutoMovieCoreVector3.create(
      profile.width * 0.6,
      0.035,
      profile.barrel - 0.08,
    ),
    AutoMovieCoreVector3.create(
      0,
      -0.02,
      breech + (profile.barrel - 0.08) / 2,
    ),
    { color: "#6b4a2f", density: 0.6 },
  );
  builder.rod(
    "barrel",
    profile.radius,
    AutoMovieCoreVector3.create(0, 0, breech),
    AutoMovieCoreVector3.create(0, 0, profile.overall),
    {
      color: "#55595f",
    },
  );
  builder.box(
    "trigger",
    AutoMovieCoreVector3.create(0.008, 0.02, 0.006),
    AutoMovieCoreVector3.create(0, -0.045, profile.pull),
    {
      color: "#55595f",
    },
  );

  builder.affordance({
    id: "grip",
    kind: "handle",
    symmetry: "none",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.create(0, -0.03, (wrist + breech) / 2),
      AutoMovieCoreVector3.create(0, 0, -1),
      AutoMovieCoreVector3.create(0, 1, 0),
    ),
    extent: null,
    grip: "power",
    aperture: 0.036,
    length: 0.09,
  });
  builder.affordance({
    id: "trigger",
    kind: "trigger",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.create(0, -0.045, profile.pull - 0.003),
      AutoMovieCoreVector3.create(0, 0, -1),
      AutoMovieCoreVector3.create(1, 0, 0),
    ),
    extent: null,
  });
  builder.affordance({
    id: "foreEnd",
    kind: "handle",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.create(0, -0.02, fore),
      AutoMovieCoreVector3.create(0, -1, 0),
      AutoMovieCoreVector3.create(0, 0, 1),
    ),
    extent: null,
    grip: "power",
    aperture: 0.04,
    length: 0.12,
  });
  builder.affordance({
    id: "butt",
    kind: "surface",
    direction: "normal",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.create(0, -profile.depth / 2 + 0.02, 0),
      AutoMovieCoreVector3.create(0, 0, -1),
      AutoMovieCoreVector3.create(1, 0, 0),
    ),
    extent: null,
  });
  builder.affordance({
    id: "muzzle",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.create(0, 0, profile.overall),
      AutoMovieCoreVector3.create(0, 0, 1),
      AutoMovieCoreVector3.create(1, 0, 0),
    ),
    extent: null,
  });

  // The swivels hang under the fore-stock's front and the butt's toe line.
  for (const [contact, z, y] of [
    ["slingFront", profile.overall - 0.15, -0.04],
    ["slingRear", wrist * 0.5, -profile.depth + 0.02],
  ] as const)
    builder.affordance({
      id: contact,
      kind: "socket",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieCoreVector3.create(0, y, z),
        AutoMovieCoreVector3.create(0, -1, 0),
        AutoMovieCoreVector3.create(0, 0, 1),
      ),
      extent: null,
    });
  return builder;
}
