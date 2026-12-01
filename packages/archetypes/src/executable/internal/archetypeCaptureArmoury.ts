import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBaseballBat } from "../../sport/AutoMovieArchetypeBaseballBat";
import { AutoMovieArchetypeBow } from "../../weapons/AutoMovieArchetypeBow";
import { AutoMovieArchetypeCannon } from "../../weapons/AutoMovieArchetypeCannon";
import { AutoMovieArchetypeClub } from "../../weapons/AutoMovieArchetypeClub";
import { AutoMovieArchetypeHandgun } from "../../weapons/AutoMovieArchetypeHandgun";
import { AutoMovieArchetypeHolster } from "../../weapons/AutoMovieArchetypeHolster";
import { AutoMovieArchetypeLongGun } from "../../weapons/AutoMovieArchetypeLongGun";
import { AutoMovieArchetypeMagazine } from "../../weapons/AutoMovieArchetypeMagazine";
import { AutoMovieArchetypePell } from "../../weapons/AutoMovieArchetypePell";
import { AutoMovieArchetypePolearm } from "../../weapons/AutoMovieArchetypePolearm";
import { AutoMovieArchetypePracticeBaton } from "../../weapons/AutoMovieArchetypePracticeBaton";
import { AutoMovieArchetypeProjectile } from "../../weapons/AutoMovieArchetypeProjectile";
import { AutoMovieArchetypeShield } from "../../weapons/AutoMovieArchetypeShield";
import { AutoMovieArchetypeStageBallProp } from "../../weapons/AutoMovieArchetypeStageBallProp";
import { AutoMovieArchetypeStageBladeCarrier } from "../../weapons/AutoMovieArchetypeStageBladeCarrier";
import { AutoMovieArchetypeStageCartridgeProp } from "../../weapons/AutoMovieArchetypeStageCartridgeProp";
import { AutoMovieArchetypeStageGrenadeProp } from "../../weapons/AutoMovieArchetypeStageGrenadeProp";
import { AutoMovieArchetypeStageHandBowProp } from "../../weapons/AutoMovieArchetypeStageHandBowProp";
import { AutoMovieArchetypeStageHolster } from "../../weapons/AutoMovieArchetypeStageHolster";
import { AutoMovieArchetypeStagePouch } from "../../weapons/AutoMovieArchetypeStagePouch";
import { AutoMovieArchetypeStageQuiver } from "../../weapons/AutoMovieArchetypeStageQuiver";
import { AutoMovieArchetypeStageRoundProp } from "../../weapons/AutoMovieArchetypeStageRoundProp";
import { AutoMovieArchetypeStageShaftToken } from "../../weapons/AutoMovieArchetypeStageShaftToken";
import { AutoMovieArchetypeStageStockBowProp } from "../../weapons/AutoMovieArchetypeStageStockBowProp";
import { AutoMovieArchetypeStageStoneProp } from "../../weapons/AutoMovieArchetypeStageStoneProp";
import { AutoMovieArchetypeSword } from "../../weapons/AutoMovieArchetypeSword";
import type { archetypeCaptureCatalog } from "./archetypeCaptureCatalog";
import { archetypeCaptureSubject } from "./archetypeCaptureSubject";

/*
 * The capture catalog's armoury: the firearms, their holsters and magazines,
 * the projectiles, bows, cannon and clubs, and the blades, shields, polearms
 * and pell, each every kind of its producers at the middle of their bands. The
 * stage carriers, tokens, bows and clubs are built by their named producers
 * under their saved kind names.
 * Returns: The subjects by name, in the catalog's order.
 */
export function archetypeCaptureArmoury(): Readonly<
  Record<string, archetypeCaptureCatalog.ISubject>
> {
  return {
    weapons: archetypeCaptureSubject.still({
      ...archetypeCaptureSubject.kinds(
        "handgun",
        AutoMovieArchetypeHandgun.FRAMES,
        (frame: AutoMovieArchetypeHandgun.Frame): AutoMovieArchetype =>
          AutoMovieArchetypeHandgun.create({ frame }),
      ),
      ...archetypeCaptureSubject.kinds(
        "holster",
        AutoMovieArchetypeHolster.KINDS,
        (kind: AutoMovieArchetypeHolster.Kind): AutoMovieArchetype =>
          carrier(kind),
      ),
      ...archetypeCaptureSubject.kinds(
        "magazine",
        AutoMovieArchetypeMagazine.KINDS,
        (kind: AutoMovieArchetypeMagazine.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeMagazine.create({ kind }),
      ),
      ...archetypeCaptureSubject.kinds(
        "projectile",
        AutoMovieArchetypeProjectile.KINDS,
        (kind: AutoMovieArchetypeProjectile.Kind): AutoMovieArchetype =>
          token(kind),
      ),
      ...archetypeCaptureSubject.kinds(
        "bow",
        AutoMovieArchetypeBow.KINDS,
        (kind: AutoMovieArchetypeBow.Kind): AutoMovieArchetype => bow(kind),
      ),
      ...archetypeCaptureSubject.kinds(
        "cannon",
        AutoMovieArchetypeCannon.KINDS,
        (kind: AutoMovieArchetypeCannon.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeCannon.create({ kind }),
      ),
      ...archetypeCaptureSubject.kinds(
        "longGun",
        AutoMovieArchetypeLongGun.KINDS,
        (kind: AutoMovieArchetypeLongGun.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeLongGun.create({ kind }),
      ),
      ...archetypeCaptureSubject.kinds(
        "club",
        AutoMovieArchetypeClub.KINDS,
        (kind: AutoMovieArchetypeClub.Kind): AutoMovieArchetype => club(kind),
      ),
    }),
    blades: archetypeCaptureSubject.still({
      ...archetypeCaptureSubject.kinds(
        "sword",
        AutoMovieArchetypeSword.KINDS,
        (kind: AutoMovieArchetypeSword.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeSword.create({ kind }),
      ),
      ...archetypeCaptureSubject.kinds(
        "shield",
        AutoMovieArchetypeShield.KINDS,
        (kind: AutoMovieArchetypeShield.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeShield.create({ kind }),
      ),
      ...archetypeCaptureSubject.kinds(
        "polearm",
        AutoMovieArchetypePolearm.KINDS,
        (kind: AutoMovieArchetypePolearm.Kind): AutoMovieArchetype =>
          AutoMovieArchetypePolearm.create({ kind }),
      ),
      pell: AutoMovieArchetypePell.create(),
    }),
  };
}

/*
 * The named carrier for each saved holster kind.
 */
function carrier(kind: AutoMovieArchetypeHolster.Kind): AutoMovieArchetype {
  if (kind === "scabbard" || kind === "sheath")
    return AutoMovieArchetypeStageBladeCarrier.create({ kind });
  if (kind === "quiver") return AutoMovieArchetypeStageQuiver.create();
  if (kind === "pouch") return AutoMovieArchetypeStagePouch.create();
  return AutoMovieArchetypeStageHolster.create();
}

/*
 * The named inert token for each saved projectile kind.
 */
function token(kind: AutoMovieArchetypeProjectile.Kind): AutoMovieArchetype {
  if (kind === "arrow" || kind === "bolt")
    return AutoMovieArchetypeStageShaftToken.create({ kind });
  if (kind === "ball") return AutoMovieArchetypeStageBallProp.create();
  if (kind === "roundShot") return AutoMovieArchetypeStageRoundProp.create();
  if (kind === "grenade") return AutoMovieArchetypeStageGrenadeProp.create();
  if (kind === "cartridge")
    return AutoMovieArchetypeStageCartridgeProp.create();
  return AutoMovieArchetypeStageStoneProp.create();
}

/*
 * The named bow silhouette for each saved bow kind.
 */
function bow(kind: AutoMovieArchetypeBow.Kind): AutoMovieArchetype {
  return kind === "crossbow"
    ? AutoMovieArchetypeStageStockBowProp.create()
    : AutoMovieArchetypeStageHandBowProp.create({ kind });
}

/*
 * The named bat or baton for each saved club kind.
 */
function club(kind: AutoMovieArchetypeClub.Kind): AutoMovieArchetype {
  return kind === "bat"
    ? AutoMovieArchetypeBaseballBat.create()
    : AutoMovieArchetypePracticeBaton.create();
}
