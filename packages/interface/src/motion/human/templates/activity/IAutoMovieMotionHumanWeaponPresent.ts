import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionManner } from "../../../profile/IAutoMovieMotionManner";
import type { IAutoMovieMotionTarget } from "../../../target/IAutoMovieMotionTarget";
import type { IAutoMovieMotionHumanWeaponTrack } from "./IAutoMovieMotionHumanWeaponTrack";

/**
 * Handling a firearm with the weapon as the effector: presenting it to an aim
 * or a ready position, the shot's recoil, and the draw and the return to a
 * holster.
 *
 * The firearm is a prop the hand holds (`AutoMovieMotionHumanObject.prop` of a handgun or a
 * long gun, taken by its `grip`); presenting and firing are the generalised
 * launcher laws of `HumanWeaponPresent` under the firearm's names, reading the
 * gun's `muzzle` and `sight` and aiming from the eye (a handgun) or the cheek
 * (a long gun) unless a row names another tip, edge or anchor.
 *
 * A shot is three actions in a chain: `draw` (a pick up of the holstered pistol
 * by its grip), `present` (the muzzle brought onto the line from the eye to the
 * target and held) and `fire` (the trigger's press, the muzzle's rise about the
 * hand and its return onto the line). `present` with a ready position lowers
 * the weapon, and `holster` puts it back.
 *
 * A handgun is held in both hands unless one is asked, the support hand wrapped
 * beside the shooting hand; a long gun (a prop that declares a `foreEnd`) takes
 * the support hand on its fore-end and is refused in one hand. A target more
 * than `TURN` degrees off the heading is refused: the performer turns first.
 *
 * Timing (all provisional, no recoil or presentation study was read): `present`
 * brings the weapon onto the line in 0.9 s at novice to 0.5 s at elite skill.
 * `fire` is the trigger press 0.1 s, the muzzle's rise 0.07 s and its return
 * 0.25 s, 0.42 s in all, the muzzle rising 14 degrees at novice to 7 at elite.
 * The bore may miss the aim point by 1 degree. A target more than 60 degrees
 * off the heading is refused.
 *
 * First pass: the target is read once at the action's start, the holster is a
 * prop where the scene stands it and does not ride the body, and no reload is
 * planned. The recoil's size and times are provisional: no recoil-recovery
 * study was read (listed as research to do).
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanWeaponPresent {
  /** What every presenting action takes. */
  export interface IWield {
    /** The held weapon's prop subject id; the bare hand when absent. */
    gun?: string;

    /** The shooting hand; the one holding the weapon, else the dominant hand, when absent. */
    hand?: AutoMovieHumanSide;

    /** How many hands hold it; 2 when absent. */
    hands?: 1 | 2;

    /**
     * The weapon's working point affordance, put on the line; `muzzle` when
     * absent.
     */
    tip?: string;

    /**
     * The affordance the working line runs from toward `tip`; absent, the
     * point's declared direction supplies it.
     */
    from?: string;

    /**
     * The weapon's sighting affordance, square to its line; `sight` when
     * absent.
     */
    edge?: string;

    /**
     * Where the line of aim starts on the body; the eye for a handgun and the
     * cheek for a long gun when absent.
     */
    anchor?: IAutoMovieMotionHumanWeaponPresent.Anchor;

    /**
     * How it is performed: a tempo that stretches the clock; at its neutral the
     * clock is the law's own.
     */
    manner?: IAutoMovieMotionManner;

    /**
     * What a shot launches, how fast, and how long after the trigger breaks.
     * Nothing is launched when absent.
     */
    shot?: IWieldShot;
  }

  /** What one shot launches from the muzzle. */
  export interface IWieldShot {
    /** The subject id of the projectile, a prop of the scene. */
    prop: string;

    /**
     * The projectile's speed out of the muzzle relative to the weapon, metres
     * per second. Published speeds to choose from:
     *
     * - Semi-automatic pistol: 365.2 (1,198 ft/s), a 9 mm +P 124 gr round from a
     *   4.0 in test barrel.
     *   https://www.sigsauer.com/9mm-p-124gr-elite-ball-m17-fmj-box-50.html
     * - Revolver: 221.0 (725 ft/s), a .45 Colt 255 gr round from a 4.75 in barrel.
     *   https://www.hornady.com/ammunition/handgun/45-colt-255-gr-cowboy
     * - Flintlock pistol: 385, one pistol of about 1700, electrically ignited.
     *   Krenn, Kalaus and Hall, Material History Review 42 (1995), p. 104,
     *   Table 1.
     *   https://journals.lib.unb.ca/index.php/MCR/article/download/17669/18944
     * - Flintlock musket: 451 to 494, five muskets, electrically ignited (the
     *   same study, pp. 102-107).
     * - M4 carbine: 905.3 (2,970 ft/s). FM 3-22.9 (2008), Table 2-1.
     *   https://archive.org/details/fm-3-22.9-rifle-marksmanship-m-16-m-4-series-weapons
     * - 12-gauge shotgun: 403.9 (1,325 ft/s), 2 3/4 in 00 buckshot, its test
     *   barrel not stated.
     *   https://le.vistaoutdoor.com/ammunition/federal/buckshot/details.aspx?id=472
     * - M1903 rifle: 806.8 (2,647 ft/s) with M1 ball. TM 9-1270 (1944), par. 4,
     *   pp. 18-19.
     *   https://archive.org/download/1944TM9-1270/1944TM9-1270_djvu.txt
     * - Kar 98k rifle: about 853.4 (2,800 ft/s), a US assessment. War Department,
     *   German Infantry Weapons (1943), p. 23.
     *   https://archive.org/download/GermanInfantryWeapons1943/GermanInfantryWeapons1943_djvu.txt
     * - Lever-action rifle: 728.5 (2,390 ft/s), a .30-30 Winchester 150 gr round,
     *   its test barrel not stated.
     *   https://winchester.com/Products/Ammunition/Rifle/Power-Point
     */
    speed: number;

    /**
     * Seconds from the trigger's break to the launch; 0 when absent. Published
     * times to choose from:
     *
     * - Bolt-action rifle: 0.0057, the M1903's firing pin. J. C. Garand, US
     *   Patent 1,780,521 (1930).
     *   https://patents.google.com/patent/US1780521A/en
     * - AR-15 carbine: 0.010, its standard hammer, the maker's figure with no
     *   method stated. Geissele, Hi-Speed National Match trigger instruction
     *   sheet, p. 2.
     *   https://308ar.com/wp-content/uploads/2017/07/GEISSELE-AR-308-HI-SPEED-NATIONAL-MATCH-TRIGGER-SET-INSTRUCTIONS.pdf
     * - Pistol, revolver, shotgun and lever action: no measured time was found;
     *   borrow from the two above, 0.0057 to 0.010.
     * - Flintlock: 0.0312 to 0.0536 from the lock's firing to the pan's flash, 80
     *   trials by an experimenter, without the main charge's ignition after it.
     *   Pletcher, Flintlock Timing, Muzzle Blasts (January 1990).
     *   https://www.blackpowdermag.com/flintlock-timing-muzzleblast-january-1990/
     */
    lock?: number;
  }

  /**
   * Where a line of aim starts: the eye, the cheek on a stock, the face a bow's
   * hand draws to, the arm a lance is couched under.
   */
  export type Anchor = "eye" | "cheek" | "face" | "arm";

  /**
   * How the weapon is carried: on the line of aim; at a ready position with the
   * muzzle down or up; or at a long arm's recover, the firelock upright with
   * its butt at the support side's breast (the 1764 Manual Exercise's position
   * from which it is cocked); or shouldered, the piece in one hand against the
   * shoulder, its butt on the hip (the manual's Position of a Soldier under
   * Arms).
   */
  export type Carriage =
    | "aim"
    | "lowReady"
    | "highReady"
    | "recover"
    | "shoulder";

  /** Parameters of presenting the weapon. */
  export interface IPresent
    extends
      IAutoMovieMotionHumanWeaponPresent.IWield,
      IAutoMovieMotionHumanWeaponTrack.IParams {
    /**
     * What it is aimed at; a place straight ahead at eye height when absent. A
     * ready position faces it without aiming.
     */
    target?: IAutoMovieMotionTarget;

    /** The carriage; `aim` when absent. */
    carriage?: IAutoMovieMotionHumanWeaponPresent.Carriage;

    /**
     * Whether the presenting arm reaches straight out along the line of aim to
     * its own reach, a bow arm extended to the target; otherwise the working
     * point is held the presentation's own share of the arm out. Not extended
     * when absent.
     */
    extended?: boolean;

    /**
     * Seconds the carriage is held once reached, at least 0, after the 0.5 to
     * 0.9 s the weapon takes to come to it; 1 s when absent.
     *
     * @minimum 0
     */
    hold?: number;
  }
}
