import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { HandgunRecipe } from "./internal/HandgunRecipe";
import { HandgunActions } from "./internal/HandgunActions";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";

/** Public operations for Auto Movie Archetype Handgun. */
export namespace AutoMovieArchetypeHandgun {
  /**
   * A handgun as a film prop: a self-loading pistol, a slide over a frame with
   * a grip, a trigger and sights; a revolver, its hammer cocking and its
   * cylinder turning; or a flintlock pistol with the musket's lock. It models
   * no effect.
   *
   * The pistol stands on the base of its grip at the origin with its muzzle
   * toward `+Z` and its backstrap at `z = 0`. The shooting hand takes the
   * `grip` from behind; the `trigger` is a part on its articulation, its face
   * `triggerReach` ahead of the backstrap, as makers measure it; the `slide`
   * runs back on its slider. `sight` and `frontSight` give the line of aim,
   * `muzzle` the end of the barrel and `magazine` the well under the grip.
   *
   * @param params The frame size, the model and a GLOCK's sights, whether it is
   *   loaded and any dimension the author fixes.
   * @param seed The seed that picks the model and the sights left free and
   *   draws every dimension left free inside its band; absent, the first model,
   *   the first sights and the middle of each band.
   * @returns The handgun.
   * @throws {AutoMovieArchetypeRefusal} For a model not of the frame, sights on
   *   a pistol without them, a fixed dimension outside its band, or one the
   *   model or the sights give.
   */
  export function create(
    params: AutoMovieArchetypeHandgun.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeHandgun.Affordance,
    AutoMovieArchetypeHandgun.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeHandgun.Dimension> =
      new AutoMovieArchetypeDrawSession<AutoMovieArchetypeHandgun.Dimension>(
        "handgun",
        AutoMovieArchetypeHandgun.UNITS,
        seed,
        params,
      );
    const frame: AutoMovieArchetypeHandgun.Frame = params.frame;
    // One of the frame's two read pistols whole, and a GLOCK's sights, which set its sight radius.
    const model: ICreateHandgunModel =
      draw.model<AutoMovieArchetypeHandgun.Model>(
        "model",
        params.model,
        HandgunRecipe.MODELS[frame],
      );
    draw.model<AutoMovieArchetypeHandgun.Sights>(
      "sights",
      params.sights,
      model.name === undefined
        ? undefined
        : AutoMovieArchetypeHandgun.SIGHTS[model.name],
    );
    draw.dimensions(HandgunRecipe.BANDS[frame], HandgunRecipe.BANDS);
    // A revolver's or a flintlock pistol's sight line, where no maker gives its radius: a revolver's from the top strap's groove to the muzzle, a flintlock's along its barrel, which carries no sights.
    if (frame === "revolver" && draw.values.sightRadius === undefined)
      draw.derive("sightRadius", HandgunActions.radius(draw.values));
    if (frame === "flintlock") draw.derive("sightRadius", draw.values.barrel!);
    const d: Partial<Record<AutoMovieArchetypeHandgun.Dimension, number>> = {
      ...draw.values,
    };
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeHandgun.Affordance,
      AutoMovieArchetypeHandgun.Dimension
    > = new AutoMovieArchetypeBuilder({
      material: "composite",
      acoustic: "metal",
      id: params.id,
      name: AutoMovieArchetypeHandgun.NAMES[frame],
      draw,
    });
    const loaded: number =
      params.loaded === true ? AutoMovieArchetypeHandgun.AMMUNITION[frame] : 0;
    if (frame === "revolver" || frame === "flintlock") {
      if (frame === "revolver") HandgunActions.revolver(builder, d);
      else HandgunActions.flintlock(builder, d);
      return builder.build(d.mass! + loaded);
    }
    const slide: number = 0.028;
    const top: number = d.height!;
    const under: number = top - slide;
    const rear: number = -0.02;
    const muzzle: number = rear + d.length!;
    const steel: string = "#2c2f33";
    builder.box(
      "grip",
      AutoMovieEngineVector3.create(0.03, under, d.gripDepth!),
      AutoMovieEngineVector3.create(0, under / 2, d.gripDepth! / 2),
      { color: steel, density: 0.5 },
    );
    builder.box(
      "slide",
      AutoMovieEngineVector3.create(d.width!, slide, d.length!),
      AutoMovieEngineVector3.create(0, top - slide / 2, (rear + muzzle) / 2),
      { color: steel },
    );
    builder.box(
      "trigger",
      AutoMovieEngineVector3.create(0.008, 0.02, 0.006),
      AutoMovieEngineVector3.create(0, under - 0.02, d.triggerReach! - 0.003),
      { color: "#55595f" },
    );

    builder.affordance({
      id: "grip",
      kind: "handle",
      symmetry: "none",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, under / 2, d.gripDepth! / 2),
        AutoMovieEngineVector3.create(0, 0, -1),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      grip: "power",
      aperture: d.gripDepth!,
      length: under,
    });
    builder.affordance({
      id: "trigger",
      kind: "trigger",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, under - 0.02, d.triggerReach!),
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      travel: d.triggerTravel!,
      parts: ["trigger"],
    });
    builder.affordance({
      id: "slide",
      kind: "slider",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, top - slide / 2, 0.01),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(0, 0, -1),
      ),
      extent: null,
      grip: "power",
      aperture: d.width!,
      travel: AutoMovieArchetypeHandgun.RACK,
      parts: ["slide"],
    });
    for (const [id, z] of [
      ["sight", rear + 0.01],
      ["frontSight", rear + 0.01 + d.sightRadius!],
    ] as const)
      builder.affordance({
        id,
        kind: "surface",
        frame: AutoMovieArchetypeFrame.upright(
          AutoMovieEngineVector3.create(0, top, z),
        ),
        extent: null,
        rides: "slide",
      });
    builder.affordance({
      id: "muzzle",
      kind: "surface",
      direction: "along",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, top - slide / 2, muzzle),
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
    });
    builder.affordance({
      id: "magazine",
      kind: "socket",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, 0, d.gripDepth! / 2),
        AutoMovieEngineVector3.create(0, -1, 0),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
    });
    return builder.build(d.mass! + loaded);
  }

  /**
   * The frames: a full-size or compact self-loading pistol, a revolver or a
   * flintlock pistol.
   */
  export type Frame = "fullSize" | "compact" | "revolver" | "flintlock";

  /** Every frame, for a caller that reads one at run time. */
  export const FRAMES: readonly AutoMovieArchetypeHandgun.Frame[] = [
    "fullSize",
    "compact",
    "revolver",
    "flintlock",
  ];

  /** Each frame's model name. */
  export const NAMES: Readonly<
    Record<AutoMovieArchetypeHandgun.Frame, string>
  > = {
    fullSize: "full-size handgun",
    compact: "compact handgun",
    revolver: "revolver",
    flintlock: "flintlock pistol",
  };

  /**
   * What a load adds, kilograms: a full magazine, the loaded mass less the mass
   * with an empty magazine, GLOCK G17 Gen5 (945 less 708 g) and G19 Gen5 (855
   * less 670 g); a revolver's five rounds, Gun Tests' Single Action Army loaded
   * at 46.02 oz less its 40.8 oz; a flintlock's ball and charge, the Graz
   * pistol's 14.45 g and 5.00 g, borrowed.
   */
  export const AMMUNITION: Readonly<
    Record<AutoMovieArchetypeHandgun.Frame, number>
  > = {
    fullSize: 0.237,
    compact: 0.185,
    revolver: (46.02 - 40.8) * AutoMovieArchetypeUnits.OUNCE,
    flintlock: 0.01445 + 0.005,
  };

  /** How far the slide is drawn back, metres: an estimate, not published. */
  export const RACK: number = 0.04;

  /**
   * The affordance ids:
   *
   * - `grip`: the grip, taken from behind.
   * - `trigger`: the trigger's face, pulled back by its travel.
   * - `slide`: the rear of the slide, a slider drawn back.
   * - `sight`, `frontSight`: the tops of the rear and front sights, which ride
   *   the slide.
   * - `muzzle`: the end of the barrel, facing forward.
   * - `magazine`: the magazine well under the grip, a socket facing down.
   * - `hammer`: a revolver's hammer, a hinge at the bore's height whose travel
   *   cocks it back to full cock.
   * - `cylinder`: a revolver's cylinder, a knob turning about its axis that
   *   follows the hammer, one chamber's sixth of a turn as the hammer reaches
   *   full cock.
   * - `gate`: a revolver's loading gate on the frame's `-X` side, the shooter's
   *   right, behind the cylinder, a hinge swung open to load.
   * - `chamber1` to `chamber6`: the chambers' mouths on the cylinder's rear face,
   *   sockets whose `+Y` points back along `-Z`, each riding the cylinder; a
   *   round is loaded into one through the open gate.
   * - `cock`: a flintlock pistol's cock, a hinge on the lock behind the touch
   *   hole whose travel draws it back to full cock.
   * - `spur`: the cock's thumb piece at its jaw, a handle the thumb draws back in
   *   a precision grip, riding `cock`.
   * - `frizzen`: the flintlock's frizzen ahead of the pan, a hinge that opens to
   *   uncover the pan.
   * - `pan`: the flintlock's priming pan beside the touch hole, a socket facing
   *   up where the priming powder goes.
   */
  export type Affordance =
    | "grip"
    | "trigger"
    | "slide"
    | "sight"
    | "frontSight"
    | "muzzle"
    | "magazine"
    | "hammer"
    | "cylinder"
    | "gate"
    | "chamber1"
    | "chamber2"
    | "chamber3"
    | "chamber4"
    | "chamber5"
    | "chamber6"
    | "cock"
    | "spur"
    | "frizzen"
    | "pan";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`, `height`, `width`: overall length, height with magazine and slide
   *   width.
   * - `sightRadius`: from the rear sight to the front sight.
   * - `triggerReach`: from the backstrap to the trigger's face.
   * - `triggerTravel`: the trigger's pull.
   * - `gripDepth`: the grip from front strap to backstrap.
   * - `barrel`: a revolver's or a flintlock pistol's barrel.
   * - `muzzleVelocity`: the shot's speed leaving the muzzle, metres per second.
   * - `lockTime`: seconds from the trigger's break to the discharge.
   * - `ball`: a flintlock pistol's ball's diameter, the calibre of the projectile
   *   it fires.
   * - `mass`: unloaded, kilograms.
   */
  export type Dimension =
    | "length"
    | "height"
    | "width"
    | "sightRadius"
    | "triggerReach"
    | "triggerTravel"
    | "gripDepth"
    | "barrel"
    | "muzzleVelocity"
    | "lockTime"
    | "ball"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<
      AutoMovieArchetypeHandgun.Dimension,
      AutoMovieArchetypeDrawSession.Unit
    >
  > = {
    length: "m",
    height: "m",
    width: "m",
    sightRadius: "m",
    triggerReach: "m",
    triggerTravel: "m",
    gripDepth: "m",
    barrel: "m",
    muzzleVelocity: "m/s",
    lockTime: "s",
    ball: "m",
    mass: "kg",
  };

  /**
   * The read model names each frame selects from in `MODELS`, `never` for a
   * frame without read models.
   */
  export interface IKindModels {
    /** The GLOCK G17 Gen5 and the SIG SAUER P320-M17. */
    fullSize: "g17" | "p320m17";

    /** The GLOCK G19 Gen5 and the SIG SAUER P320-M18. */
    compact: "g19" | "p320m18";

    /** Colt's Single Action Army, 7.5 in barrel, and Ruger's Vaquero 5104. */
    revolver: "saa75" | "vaquero5104";

    /** The Light Dragoon and the Sea Service flintlock pistols. */
    flintlock: "lightDragoon" | "seaService";
  }

  /**
   * The read handguns: the GLOCK G17 Gen5 and the SIG SAUER P320-M17 full-size,
   * the G19 Gen5 and the P320-M18 compact; Colt's Single Action Army with a 7.5
   * in barrel and Ruger's Vaquero 5104; the Light Dragoon and the Sea Service
   * flintlock pistols.
   */
  export type Model = IKindModels[Frame];

  /** A GLOCK's sights, which set its sight radius: polymer, steel or GNS. */
  export type Sights = "polymer" | "steel" | "gns";

  /**
   * Each frame's pistols whole, the default first, each from its own maker's
   * table:
   *
   * - G17 Gen5: 202 mm long, 139 mm high with magazine, slide 25.5 mm wide,
   *   trigger distance 70 mm, 708 g with an empty magazine
   *   (https://eu.glock.com/en/products/pistols/g17-gen5).
   * - P320-M17: 8.5 in (216 mm) long, 5.5 in (139 mm) high, 6.6 in (168 mm) sight
   *   radius, 29.6 oz (839.1 g), the magazine state not stated
   *   (https://www.sigsauer.com/p320-m17.html; the 216 mm of the two 10-round
   *   SKUs, the first SKU's 6.6 in overall length repeating its sight radius).
   * - G19 Gen5: 185 mm long, 128 mm high, slide 25.5 mm wide, trigger distance 70
   *   mm, 670 g with an empty magazine
   *   (https://eu.glock.com/en/products/pistols/g19-gen5).
   * - P320-M18: 7.2 in (183 mm) long, 5.5 in (140 mm) high, 5.8 in (147 mm) sight
   *   radius, 28.1 oz (797 g), the magazine state not stated
   *   (https://www.sigsauer.com/p320-m18.html).
   * - Single Action Army 7.5 in, as Gun Tests measured it: 13.0 in long, 5.5 in
   *   high, 1.6 in wide, sight radius 8.5 in, trigger span 2.8 in, 40.8 oz
   *   unloaded
   *   (https://www.gun-tests.com/handguns/revolvers/colt-single-action-army-7-5-inch-p1870-45-colt/).
   * - Vaquero 5104, Ruger's spec sheet: barrel 5.50 in, 11.12 in overall, 41 oz
   *   (https://ruger.com/products/vaqueroStainless/specSheets/5104.html).
   * - Light Dragoon pistol, Museums Victoria ST 21852: 39.7 cm long, 14 cm high,
   *   5.5 cm wide, a 9 in barrel
   *   (https://collections.museumsvictoria.com.au/items/373561).
   * - Sea Service pistol, third model, Royal Museums Greenwich AAA2441: overall
   *   180 x 500 x 40 mm, a 12 in barrel
   *   (https://rmg.co.uk/collections/objects/rmgc-object-2440).
   */
  export const MODELS: Readonly<{
    [K in Frame]: Readonly<
      Record<IKindModels[K], Readonly<Partial<Record<Dimension, number>>>>
    >;
  }> = HandgunRecipe.MODELS;

  /**
   * A GLOCK's sight radius by its sights, the maker's tables: G17 Gen5 165, 164
   * and 163 mm, G19 Gen5 153, 152 and 151 mm for polymer, steel and GNS. A SIG
   * SAUER's is its model's.
   */
  export const SIGHTS: Readonly<
    Partial<
      Record<
        AutoMovieArchetypeHandgun.Model,
        Readonly<
          Record<
            AutoMovieArchetypeHandgun.Sights,
            Readonly<
              Partial<Record<AutoMovieArchetypeHandgun.Dimension, number>>
            >
          >
        >
      >
    >
  > = {
    g17: {
      polymer: { sightRadius: 0.165 },
      steel: { sightRadius: 0.164 },
      gns: { sightRadius: 0.163 },
    },
    g19: {
      polymer: { sightRadius: 0.153 },
      steel: { sightRadius: 0.152 },
      gns: { sightRadius: 0.151 },
    },
  };

  /**
   * The parameters: the frame, the model and its sights, whether it is loaded,
   * and any free dimension fixed to a value inside its band.
   */
  export type IParams = {
    [K in Frame]: IKindParams<K>;
  }[Frame];

  /** One frame's parameters, offering only the models that frame reads. */
  export interface IKindParams<K extends Frame> extends Partial<
    Record<Dimension, number>
  > {
    /** Which frame size. */
    frame: K;

    /** Which of the frame's read pistols; picked from the seed when absent. */
    model?: IKindModels[K];

    /**
     * A GLOCK's sights; picked from the seed when absent. A SIG SAUER has none
     * to choose.
     */
    sights?: Sights;

    /**
     * Whether the magazine is full, which adds its published mass; empty when
     * absent.
     */
    loaded?: boolean;

    /** The model's id, unique in a scene; `handgun` when absent. */
    id?: string;
  }

  /** The band of each free dimension a model leaves, by frame. */
  export const BANDS: Readonly<
    Record<Frame, Readonly<Partial<Record<Dimension, IAutoMovieArchetypeBand>>>>
  > = HandgunRecipe.BANDS;
}

interface ICreateHandgunModel {
  name: AutoMovieArchetypeHandgun.Model | undefined;
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeHandgun.Dimension, number>>
  >;
}
