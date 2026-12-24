import {
  AutoMovieMotionEquineGait,
  AutoMovieMotionQuadrupedGait,
} from "@automovie/motions";

const { MEASURED }: typeof AutoMovieMotionEquineGait = AutoMovieMotionEquineGait;

/** Share of a foot's travel that the top joint of its limb follows. Authored for the scenes. */
const FOLLOW = { fore: 0.3, hind: 0.3 } as const;

/** A level back and a still head, for an animal whose walk no source here measures. */
const LEVEL = { bob: 0, nod: { range: 0, timing: "support" } } as const;

/** Phases of a walk whose hind foot lands a share of a stride before the fore foot of its side. */
function lateral(lag: number): AutoMovieMotionQuadrupedGait.IWalk["phases"] {
  return { leftFore: 0, rightFore: 0.5, leftHind: 1 - lag, rightHind: 0.5 - lag };
}

/**
 * The gaits of the animals that the scenes and the motion profile move, each as the whole table
 * that `AutoMovieMotionLegged` takes. A scene names one of these or gives a table of its own.
 *
 * @todo `AutoMovieMotionEquineGait` and `AutoMovieMotionQuadrupedGait` publish the clock of each
 *   animal without its reference height, lag and pose. Once they do, this table goes.
 */
export const GALLERY_GAITS = {
  /**
   * The clock of eight Icelandic horses, read by a horse of any height at the same Froude number.
   *
   * - `reference`: 1.41 m, the breed's mean withers (Stefansdottir et al. 2014). The paper of the
   *   clock gives no height in its abstract, which is all that was read.
   * - `trot`: a horse of any size breaks into a trot at a Froude number of 0.35 on its leg
   *   (Griffin et al. 2004, J Exp Biol 207:4215). For a leg of 1.17 m, 0.83 of the withers, that is
   *   2 m/s, the slowest trot of the clock.
   * - `canter` and `gallop`: the middle of the speeds both gaits cover, 5.25 and 6.75 m/s. On that
   *   leg they are 2.4 and 4 as Froude numbers.
   * - Bob, nod and fold are measured at the walk and the trot, lift at the trot. The walk's lift is
   *   authored. The canter and the gallop take the trot's bob, fold and lift and the canter's nod,
   *   because no source here measures theirs.
   * - `gallopHind`: the fore foot's share of the stride, 0.35 to 0.37, and a gathered flight of 0.05
   *   to 0.07 after it, which is authored.
   */
  equine: AutoMovieMotionEquineGait.gaits({
    reference: 1.41,
    hysteresis: 0,
    follow: FOLLOW,
    pose: {
      walk: {
        bob: MEASURED.walkBob,
        nod: MEASURED.walkNod,
        fold: MEASURED.walkFold,
        lift: { fore: 0.04, hind: 0.04 },
      },
      trot: {
        bob: MEASURED.trotBob,
        nod: MEASURED.trotNod,
        fold: MEASURED.trotFold,
        lift: MEASURED.trotLift,
      },
      canter: {
        bob: MEASURED.trotBob,
        nod: MEASURED.canterNod,
        fold: MEASURED.trotFold,
        lift: MEASURED.trotLift,
      },
      gallop: {
        bob: MEASURED.trotBob,
        nod: MEASURED.canterNod,
        fold: MEASURED.trotFold,
        lift: MEASURED.trotLift,
      },
    },
    gallopHind: 0.42,
    changes: {
      trot: { type: "speed", speed: 2 },
      canter: { type: "overlap" },
      gallop: { type: "overlap" },
    },
  }),

  /** One mean walk of Labradors at one speed. Lag, fold and lift are authored for the scenes. */
  dog: AutoMovieMotionQuadrupedGait.walk({
    ...LEVEL,
    reference: 0.55,
    scaling: "absolute",
    rows: AutoMovieMotionQuadrupedGait.WALK.dog,
    phases: lateral(0.15),
    fold: { fore: 45, hind: 30 },
    lift: { fore: 0.04, hind: 0.04 },
    follow: FOLLOW,
  }),

  /** One mean walk of oxen at one speed. Fold and lift are authored for the scenes. */
  ox: AutoMovieMotionQuadrupedGait.walk({
    ...LEVEL,
    reference: 1.2,
    scaling: "absolute",
    rows: AutoMovieMotionQuadrupedGait.WALK.ox,
    phases: lateral(0.22450064886615764),
    fold: { fore: 45, hind: 30 },
    lift: { fore: 0.04, hind: 0.04 },
    follow: FOLLOW,
  }),
} as const satisfies Record<string, AutoMovieMotionQuadrupedGait.ITable>;
