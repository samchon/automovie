import type { AutoMovieCompilerModel } from "@automovie/compiler";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { BLADE_PROP_INPUTS } from "../cases/internal/BLADE_PROP_INPUTS";
import { COSTUME_INPUTS } from "../cases/internal/COSTUME_INPUTS";
import { FIREARM_SIEGE_INPUTS } from "../cases/internal/FIREARM_SIEGE_INPUTS";
import { PROJECTILE_INPUTS } from "../cases/internal/PROJECTILE_INPUTS";
import { SPORT_INPUTS } from "../cases/internal/SPORT_INPUTS";
import { AutoMovieArchetypeBaseballBat } from "../../models/sport/equipment/AutoMovieArchetypeBaseballBat";
import { AutoMovieArchetypeBow } from "../../models/weapons/AutoMovieArchetypeBow";
import { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import { AutoMovieArchetypeClub } from "../../models/weapons/AutoMovieArchetypeClub";
import { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";
import { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";
import { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";
import { AutoMovieArchetypeMagazine } from "../../models/weapons/AutoMovieArchetypeMagazine";
import { AutoMovieArchetypePell } from "../../models/weapons/AutoMovieArchetypePell";
import { AutoMovieArchetypePolearm } from "../../models/weapons/AutoMovieArchetypePolearm";
import { AutoMovieArchetypePracticeBaton } from "../../models/weapons/AutoMovieArchetypePracticeBaton";
import { AutoMovieArchetypeProjectile } from "../../models/weapons/AutoMovieArchetypeProjectile";
import { AutoMovieArchetypeShield } from "../../models/weapons/AutoMovieArchetypeShield";
import { AutoMovieArchetypeStageBallProp } from "../../models/weapons/AutoMovieArchetypeStageBallProp";
import { AutoMovieArchetypeStageBladeCarrier } from "../../models/weapons/AutoMovieArchetypeStageBladeCarrier";
import { AutoMovieArchetypeStageCartridgeProp } from "../../models/weapons/AutoMovieArchetypeStageCartridgeProp";
import { AutoMovieArchetypeStageGrenadeProp } from "../../models/weapons/AutoMovieArchetypeStageGrenadeProp";
import { AutoMovieArchetypeStageHandBowProp } from "../../models/weapons/AutoMovieArchetypeStageHandBowProp";
import { AutoMovieArchetypeStageHolster } from "../../models/weapons/AutoMovieArchetypeStageHolster";
import { AutoMovieArchetypeStagePouch } from "../../models/weapons/AutoMovieArchetypeStagePouch";
import { AutoMovieArchetypeStageQuiver } from "../../models/weapons/AutoMovieArchetypeStageQuiver";
import { AutoMovieArchetypeStageRoundProp } from "../../models/weapons/AutoMovieArchetypeStageRoundProp";
import { AutoMovieArchetypeStageShaftToken } from "../../models/weapons/AutoMovieArchetypeStageShaftToken";
import { AutoMovieArchetypeStageStockBowProp } from "../../models/weapons/AutoMovieArchetypeStageStockBowProp";
import { AutoMovieArchetypeStageStoneProp } from "../../models/weapons/AutoMovieArchetypeStageStoneProp";
import { AutoMovieArchetypeSword } from "../../models/weapons/AutoMovieArchetypeSword";
import type { ArchetypeCaptureSubjectFactory } from "./capture-subjects/ArchetypeCaptureSubjectFactory";
import type { IArchetypeCaptureSubject } from "./capture-subjects/IArchetypeCaptureSubject";
import { archetypeCaptureKinds } from "./capture-subjects/archetypeCaptureKinds";
import { createStillArchetypeCaptureSubject } from "./capture-subjects/createStillArchetypeCaptureSubject";

/**
 * The capture catalog's armoury: the firearms, their holsters and magazines,
 * the projectiles, bows, cannon and clubs, and the blades, shields, polearms
 * and pell, each every kind of its producers at the middle of their bands. The
 * stage carriers, tokens, bows and clubs are built by their named producers
 * under their saved kind names.
 *
 * @returns The subjects by name, in the catalog's order.
 */
export function archetypeCaptureArmoury(): Readonly<
  Record<string, ArchetypeCaptureSubjectFactory>
> {
  return {
    weapons: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => createStillArchetypeCaptureSubject(compiler, {
      ...archetypeCaptureKinds(
        "handgun",
        AutoMovieArchetypeHandgun.FRAMES,
        (frame: AutoMovieArchetypeHandgun.Frame): IAutoMovieModelDeclaration =>
          AutoMovieArchetypeHandgun.create(
            {
              location: {
                file: "src/executable/internal/archetypeCaptureArmoury.ts",
                line: 55,
                column: 11,
              },
              ...FIREARM_SIEGE_INPUTS.handgun[frame],
            },
            1,
          ),
      ),
      ...archetypeCaptureKinds(
        "holster",
        AutoMovieArchetypeHolster.KINDS,
        (kind: AutoMovieArchetypeHolster.Kind): IAutoMovieModelDeclaration =>
          carrier(kind),
      ),
      ...archetypeCaptureKinds(
        "magazine",
        AutoMovieArchetypeMagazine.KINDS,
        (kind: AutoMovieArchetypeMagazine.Kind): IAutoMovieModelDeclaration =>
          AutoMovieArchetypeMagazine.create(
            {
              location: {
                file: "src/executable/internal/archetypeCaptureArmoury.ts",
                line: 78,
                column: 11,
              },
              kind,
            },
            1,
          ),
      ),
      ...archetypeCaptureKinds(
        "projectile",
        AutoMovieArchetypeProjectile.KINDS,
        (kind: AutoMovieArchetypeProjectile.Kind): IAutoMovieModelDeclaration =>
          token(kind),
      ),
      ...archetypeCaptureKinds(
        "bow",
        AutoMovieArchetypeBow.KINDS,
        (kind: AutoMovieArchetypeBow.Kind): IAutoMovieModelDeclaration =>
          bow(kind),
      ),
      ...archetypeCaptureKinds(
        "cannon",
        AutoMovieArchetypeCannon.KINDS,
        (kind: AutoMovieArchetypeCannon.Kind): IAutoMovieModelDeclaration =>
          AutoMovieArchetypeCannon.create(
            {
              location: {
                file: "src/executable/internal/archetypeCaptureArmoury.ts",
                line: 86,
                column: 11,
              },
              ...FIREARM_SIEGE_INPUTS.cannon[kind],
            },
            1,
          ),
      ),
      ...archetypeCaptureKinds(
        "longGun",
        AutoMovieArchetypeLongGun.KINDS,
        (kind: AutoMovieArchetypeLongGun.Kind): IAutoMovieModelDeclaration =>
          AutoMovieArchetypeLongGun.create(
            {
              location: {
                file: "src/executable/internal/archetypeCaptureArmoury.ts",
                line: 92,
                column: 11,
              },
              ...FIREARM_SIEGE_INPUTS.longGun[kind],
            },
            1,
          ),
      ),
      ...archetypeCaptureKinds(
        "club",
        AutoMovieArchetypeClub.KINDS,
        (kind: AutoMovieArchetypeClub.Kind): IAutoMovieModelDeclaration =>
          club(kind),
      ),
    }),
    blades: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => createStillArchetypeCaptureSubject(compiler, {
      ...archetypeCaptureKinds(
        "sword",
        AutoMovieArchetypeSword.KINDS,
        (kind: AutoMovieArchetypeSword.Kind): IAutoMovieModelDeclaration =>
          AutoMovieArchetypeSword.create(
            {
              location: {
                file: "src/executable/internal/archetypeCaptureArmoury.ts",
                line: 141,
                column: 11,
              },
              ...BLADE_PROP_INPUTS.sword[kind],
            },
            1,
          ),
      ),
      ...archetypeCaptureKinds(
        "shield",
        AutoMovieArchetypeShield.KINDS,
        (kind: AutoMovieArchetypeShield.Kind): IAutoMovieModelDeclaration =>
          AutoMovieArchetypeShield.create(
            {
              location: {
                file: "src/executable/internal/archetypeCaptureArmoury.ts",
                line: 155,
                column: 11,
              },
              ...BLADE_PROP_INPUTS.shield[kind],
            },
            1,
          ),
      ),
      ...archetypeCaptureKinds(
        "polearm",
        AutoMovieArchetypePolearm.KINDS,
        (kind: AutoMovieArchetypePolearm.Kind): IAutoMovieModelDeclaration =>
          AutoMovieArchetypePolearm.create(
            {
              location: {
                file: "src/executable/internal/archetypeCaptureArmoury.ts",
                line: 169,
                column: 11,
              },
              ...BLADE_PROP_INPUTS.polearm[kind],
            },
            1,
          ),
      ),
      pell: AutoMovieArchetypePell.create({
        location: {
          file: "src/executable/internal/archetypeCaptureArmoury.ts",
          line: 183,
          column: 13,
        },
        ...BLADE_PROP_INPUTS.pell,
      }),
    }),
  };
}

/*
 * The named carrier for each saved holster kind.
 */
function carrier(
  kind: AutoMovieArchetypeHolster.Kind,
): IAutoMovieModelDeclaration {
  const location = {
    file: "src/executable/internal/archetypeCaptureArmoury.ts",
    line: 132,
    column: 3,
  } as const;
  if (kind === "scabbard" || kind === "sheath")
    return AutoMovieArchetypeStageBladeCarrier.create(
      { location, kind, ...COSTUME_INPUTS[kind] },
      1,
    );
  if (kind === "quiver")
    return AutoMovieArchetypeStageQuiver.create(
      { location, ...COSTUME_INPUTS.quiver },
      1,
    );
  if (kind === "pouch")
    return AutoMovieArchetypeStagePouch.create(
      { location, ...COSTUME_INPUTS.pouch },
      1,
    );
  return AutoMovieArchetypeStageHolster.create(
    { location, ...COSTUME_INPUTS.holster },
    1,
  );
}

/*
 * The named inert token for each saved projectile kind.
 */
function token(
  kind: AutoMovieArchetypeProjectile.Kind,
): IAutoMovieModelDeclaration {
  const location = {
    file: "src/executable/internal/archetypeCaptureArmoury.ts",
    line: 141,
    column: 3,
  } as const;
  if (kind === "arrow")
    return AutoMovieArchetypeStageShaftToken.create(
      { location, kind, ...PROJECTILE_INPUTS.arrow },
      1,
    );
  if (kind === "bolt")
    return AutoMovieArchetypeStageShaftToken.create(
      { location, kind, ...PROJECTILE_INPUTS.boltNmm11461 },
      1,
    );
  if (kind === "ball")
    return AutoMovieArchetypeStageBallProp.create({
      location,
      ...PROJECTILE_INPUTS.ball,
    });
  if (kind === "roundShot")
    return AutoMovieArchetypeStageRoundProp.create({
      location,
      ...PROJECTILE_INPUTS.roundShot,
    });
  if (kind === "grenade")
    return AutoMovieArchetypeStageGrenadeProp.create({
      location,
      ...PROJECTILE_INPUTS.grenade,
    });
  if (kind === "cartridge")
    return AutoMovieArchetypeStageCartridgeProp.create({
      location,
      ...PROJECTILE_INPUTS.cartridge,
    });
  return AutoMovieArchetypeStageStoneProp.create(
    { location, ...PROJECTILE_INPUTS.stone },
    1,
  );
}

/*
 * The named bow silhouette for each saved bow kind.
 */
function bow(kind: AutoMovieArchetypeBow.Kind): IAutoMovieModelDeclaration {
  const location = {
    file: "src/executable/internal/archetypeCaptureArmoury.ts",
    line: 204,
    column: 3,
  } as const;
  if (kind === "crossbow")
    return AutoMovieArchetypeStageStockBowProp.create(
      { location, triggerTravel: 0.01, spanning: "cranequin" },
      1,
    );
  if (kind === "recurve")
    return AutoMovieArchetypeStageHandBowProp.create(
      { location, kind, depth: 0.03, mass: 1.8, draw: 160 },
      1,
    );
  if (kind === "horseBow")
    return AutoMovieArchetypeStageHandBowProp.create(
      {
        location,
        kind,
        depth: 0.025,
        nockHeight: 0.012,
        riserLength: 0.25,
      },
      1,
    );
  return AutoMovieArchetypeStageHandBowProp.create(
    { location, kind, nockHeight: 0.012 },
    1,
  );
}

/*
 * The named bat or baton for each saved club kind.
 */
function club(kind: AutoMovieArchetypeClub.Kind): IAutoMovieModelDeclaration {
  const location = {
    file: "src/executable/internal/archetypeCaptureArmoury.ts",
    line: 240,
    column: 3,
  } as const;
  return kind === "bat"
    ? AutoMovieArchetypeBaseballBat.create(
        { location, ...SPORT_INPUTS.baseballBat },
        1,
      )
    : AutoMovieArchetypePracticeBaton.create({ location, mass: 0.55 }, 1);
}
