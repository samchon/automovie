import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { PROJECTILE_INPUTS } from "../cases/internal/PROJECTILE_INPUTS";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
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
    weapons: (): IArchetypeCaptureSubject => createStillArchetypeCaptureSubject({
      ...archetypeCaptureKinds(
        "handgun",
        AutoMovieArchetypeHandgun.FRAMES,
        (frame: AutoMovieArchetypeHandgun.Frame): AutoMovieArchetype =>
          requireArchetypeFixture(AutoMovieArchetypeHandgun.create({ frame })),
      ),
      ...archetypeCaptureKinds(
        "holster",
        AutoMovieArchetypeHolster.KINDS,
        (kind: AutoMovieArchetypeHolster.Kind): AutoMovieArchetype =>
          carrier(kind),
      ),
      ...archetypeCaptureKinds(
        "magazine",
        AutoMovieArchetypeMagazine.KINDS,
        (kind: AutoMovieArchetypeMagazine.Kind): AutoMovieArchetype =>
          requireArchetypeFixture(AutoMovieArchetypeMagazine.create({ kind })),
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
        (kind: AutoMovieArchetypeBow.Kind): AutoMovieArchetype => bow(kind),
      ),
      ...archetypeCaptureKinds(
        "cannon",
        AutoMovieArchetypeCannon.KINDS,
        (kind: AutoMovieArchetypeCannon.Kind): AutoMovieArchetype =>
          requireArchetypeFixture(AutoMovieArchetypeCannon.create({ kind })),
      ),
      ...archetypeCaptureKinds(
        "longGun",
        AutoMovieArchetypeLongGun.KINDS,
        (kind: AutoMovieArchetypeLongGun.Kind): AutoMovieArchetype =>
          requireArchetypeFixture(AutoMovieArchetypeLongGun.create({ kind })),
      ),
      ...archetypeCaptureKinds(
        "club",
        AutoMovieArchetypeClub.KINDS,
        (kind: AutoMovieArchetypeClub.Kind): AutoMovieArchetype => club(kind),
      ),
    }),
    blades: (): IArchetypeCaptureSubject => createStillArchetypeCaptureSubject({
      ...archetypeCaptureKinds(
        "sword",
        AutoMovieArchetypeSword.KINDS,
        (kind: AutoMovieArchetypeSword.Kind): AutoMovieArchetype =>
          requireArchetypeFixture(AutoMovieArchetypeSword.create({ kind })),
      ),
      ...archetypeCaptureKinds(
        "shield",
        AutoMovieArchetypeShield.KINDS,
        (kind: AutoMovieArchetypeShield.Kind): AutoMovieArchetype =>
          requireArchetypeFixture(AutoMovieArchetypeShield.create({ kind })),
      ),
      ...archetypeCaptureKinds(
        "polearm",
        AutoMovieArchetypePolearm.KINDS,
        (kind: AutoMovieArchetypePolearm.Kind): AutoMovieArchetype =>
          requireArchetypeFixture(AutoMovieArchetypePolearm.create({ kind })),
      ),
      pell: requireArchetypeFixture(AutoMovieArchetypePell.create()),
    }),
  };
}

/*
 * The named carrier for each saved holster kind.
 */
function carrier(kind: AutoMovieArchetypeHolster.Kind): AutoMovieArchetype {
  if (kind === "scabbard" || kind === "sheath")
    return requireArchetypeFixture(AutoMovieArchetypeStageBladeCarrier.create({ kind }));
  if (kind === "quiver")
    return requireArchetypeFixture(AutoMovieArchetypeStageQuiver.create());
  if (kind === "pouch")
    return requireArchetypeFixture(AutoMovieArchetypeStagePouch.create());
  return requireArchetypeFixture(AutoMovieArchetypeStageHolster.create());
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
function bow(kind: AutoMovieArchetypeBow.Kind): AutoMovieArchetype {
  return kind === "crossbow"
    ? requireArchetypeFixture(AutoMovieArchetypeStageStockBowProp.create())
    : requireArchetypeFixture(
        AutoMovieArchetypeStageHandBowProp.create({ kind }),
      );
}

/*
 * The named bat or baton for each saved club kind.
 */
function club(kind: AutoMovieArchetypeClub.Kind): AutoMovieArchetype {
  return kind === "bat"
    ? requireArchetypeFixture(AutoMovieArchetypeBaseballBat.create())
    : requireArchetypeFixture(AutoMovieArchetypePracticeBaton.create());
}
