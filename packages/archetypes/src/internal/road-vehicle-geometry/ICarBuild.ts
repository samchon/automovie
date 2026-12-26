import type { IVehicleBeam } from "../vehicle-structures/IVehicleBeam";
import type { IVehicleLenses } from "../vehicle-structures/IVehicleLenses";
import type { ICarRecipeHandle } from "./ICarRecipeHandle";

/**
 * What a car is built to where neither its model nor its dimensions say more:
 * thicknesses, fittings and controls. Metres unless stated.
 */
export interface ICarBuild {
  /** The body's sheets. */
  sheet: {
    /** The side panels. */
    skin: number;

    /** The lining of a wheelhouse, the firewall and the cowl. */
    liner: number;

    /** The strip of side panel between a wheel arch and the rear door. */
    lip: number;

    /** The roof. */
    roof: number;

    /** The bumper along the car. */
    bumper: number;

    /** The cabin's floor. */
    floor: number;

    /** The windscreen's glass. */
    pane: number;

    /** A load room's side walls. */
    wall: number;

    /** The rear panel, a load room's rear doors and a bed's tailgate. */
    rear: number;

    /** The partition before a load room or a bed. */
    partition: number;

    /** A bed's floor. */
    bed: number;
  };

  /** The lamps' lenses and the head lamps' beams. */
  lamps: {
    /** A lens's outer edge inside the body's side, and its face off what it is set in. */
    margin: number;
    proud: number;

    /** A head lamp's width, and its height as a share of the room over the bumper. */
    head: { width: number; height: number };

    /** A front indicator's width, outside its head lamp. */
    front: number;

    /**
     * A tail lamp's width, which a bed's side limits instead, its height, its top below the
     * belt line, and the height of the indicator under it.
     */
    rear: { width: number; height: number; below: number; indicator: number };

    beam: IVehicleBeam;

    /** The lenses' colours, unlit and lit. */
    lenses: IVehicleLenses;
  };

  /** The bonnet's lid: its thickness, its inset from each side, its front edge's depth as a seat. */
  bonnet: { lid: number; inset: number; perch: number };

  /**
   * The engine between the front wheelhouses: its width as a share of the room
   * between them, its height as a share of the room under the bonnet's leading
   * edge, and what it leaves free to the bumper and to the firewall.
   */
  engine: { width: number; height: number; gap: number };

  /** The roof's pillars: radius, middle inside the body's side, and the windscreen's lean back. */
  pillar: { radius: number; inset: number; lean: number };

  /** The windscreen's two wipers. */
  wiper: {
    /** Where each turns: its share of the screen's half width toward the driver's side. */
    pivots: { driver: number; passenger: number };

    /** Its turning point above the screen's foot, along the glass. */
    foot: number;

    /** The longest it is, as a share of the screen's half width and of its height. */
    wide: number;
    high: number;

    /** The radii of its spindle and its arm. */
    spindle: number;
    arm: number;

    /**
     * The blade's radius and its gap to the glass, the share of the wiper's length
     * at which it begins, and the share at which the arm holds it.
     */
    blade: { radius: number; gap: number; from: number; held: number };

    /** How far it swings up from the screen's foot, degrees. */
    sweep: number;
  };

  /** A wheel's hub cap outside its tyre: thickness, height as a share of the radius, width. */
  hub: { cap: number; share: number; width: number };

  /** A side door's leaf, flush with the body's side, its glass, and its outside handle's rod. */
  door: {
    /** The leaf's thickness, and its outer sheet's, which closes over the shut line. */
    panel: number;
    skin: number;
    glass: number;

    /** The glass inside the leaf's edges. */
    inset: number;

    /** The shut line behind the leaf, to the edge of its opening. */
    gap: number;

    /** The leaf inside its outer sheet ends this far ahead of it, so that it swings out past the opening. */
    rebate: number;

    /** The handle's radius. */
    rod: number;

    /** The pocket in a leaf's outer face that holds the handle: how deep and how high. */
    pocket: { depth: number; height: number };
  };

  /** An outside handle's drop below the belt, its place ahead of the door's edge and its length. */
  handle: ICarRecipeHandle;

  /** A van's sliding leaf, flush with the body's side, and what guides it. */
  sliding: {
    /** The leaf's thickness, less than the wall's by the seal's and more than the depth of its handle's pocket. */
    panel: number;

    /** The seal behind the leaf's edges: its thickness and how far it laps over the opening. */
    seal: { thickness: number; lap: number };

    /** The first way back, over which the leaf comes out of its opening. */
    release: number;

    /** The height of the groove in the wall behind the opening. */
    groove: number;

    /** The arm on the leaf's rear edge that runs in the groove. */
    arm: { depth: number; height: number; length: number };
  };

  /** The handles on a van's rear doors: their mounts' width and depth, and the rod off the leaf. */
  cargoHandle: { mount: number; depth: number; standoff: number };

  /** How far a van's rear doors and a pickup's tailgate open, degrees. */
  opening: { cargoDoors: number; tailgate: number };

  /** The boot: each lid's thickness and inset, and its floor above the cabin's. */
  boot: { sedanLid: number; hatchLid: number; inset: number; load: number };

  /** The seats. */
  seat: {
    /** A front seat's width. */
    width: number;

    /** The cushion's depth and thickness. */
    depth: number;
    cushion: number;

    /** The back above its hinge and behind it. */
    backHeight: number;
    backDepth: number;

    /** The seating reference ahead of the back's hinge. */
    offset: number;

    /** The last row's reclined back off the partition. */
    gap: number;

    /** The rear bench off a wheelhouse, and off a belt's reel in a pickup. */
    besideWheelhouse: number;
    besideReel: number;
  };

  /** The steering wheel's rim and spoke, and the column's radius and length. */
  steering: { rim: number; spoke: number; column: number; length: number };

  /** The steering wheel's hub and the horn's pad on it. */
  horn: {
    hub: number;

    /** The hub behind and before the wheel's middle. */
    back: number;
    face: number;

    /** The pad's radius, its thickness and its room once pressed. */
    pad: number;
    thickness: number;
    room: number;
  };

  /** The turn-signal stalk. */
  stalk: {
    radius: number;
    behind: number;

    /** Its two ends from the column's middle, and the part the fingers move. */
    root: number;
    tip: number;
    grip: number;

    /** Its turn to either side, degrees. */
    swing: number;
  };

  /** The column's shroud and its two ends behind the wheel. */
  shroud: { width: number; depth: number; far: number; near: number };

  /** The key's cylinder or the start button on the shroud, and the key's turn in degrees. */
  ignition: { radius: number; x: number; z: number; length: number; turn: number };

  /** The pedals' pads, and the guided stems that hold them. */
  pedal: {
    accelerator: { width: number; depth: number };

    /** The brake's and the clutch's pad. */
    foot: { width: number; depth: number };
    thickness: number;

    /** The stem's radius, and the guide's outer radius and bore. */
    stem: number;
    guide: number;
    bore: number;

    /** Room between the pressed pad and its guide. */
    clear: number;

    /** The stem in its guide at rest, and the guide past the pressed stem's foot. */
    held: number;
    past: number;

    /** The stay's radius. */
    stay: number;
  };

  /** The console between the front seats, its middle ahead of their reference. */
  console: { width: number; height: number; length: number; ahead: number };

  /** The gear lever on the console and its knob. */
  gear: { radius: number; height: number; ahead: number; knob: number; knobLength: number };

  /** The parking brake's lever on the console, or its button in the same place. */
  parking: {
    radius: number;

    /** The lever's foot beside and behind the console's middle. */
    beside: number;
    behind: number;

    /** The lever's head above the console and ahead of its middle. */
    rise: number;
    ahead: number;

    /** The sleeve's radius, its start along the lever as a share, and its grip's length. */
    sleeve: number;
    sleeveStart: number;
    grip: number;

    /** The button's width, height and depth. */
    button: readonly [number, number, number];

    /** The share of the lever's swing past which the brake holds. */
    holds: number;
  };

  /** The rear-view mirror under the roof. */
  mirror: {
    width: number;
    height: number;
    glass: number;

    /** The housing's width, height and depth. */
    housing: readonly [number, number, number];

    /** Its place ahead of the front seating reference and below the roof's top. */
    ahead: number;
    below: number;
    stem: number;
  };

  /** A front door's outside mirror. */
  doorMirror: {
    width: number;
    height: number;
    glass: number;

    /** The housing's width, height and depth. */
    housing: readonly [number, number, number];

    /** The housing's middle outside the body's side and behind the hinge. */
    outside: number;
    behind: number;

    /** The arm's radius, and its root below the leaf's top, clear of the glass. */
    arm: number;
    root: number;
  };

  /** A door's inside latch: a lever on a stem that slides in a cup. */
  latch: {
    thickness: number;
    height: number;
    length: number;

    /** The lever's middle below the leaf's top and ahead of its rear edge. */
    drop: number;
    ahead: number;

    /** The stem's place ahead of the lever's middle and its radius. */
    stemAhead: number;
    stem: number;

    /** The cup's outer radius and bore. */
    cup: number;
    bore: number;

    /** The stem's foot off the panel, its length left in the cup, and the lever off the cup. */
    foot: number;
    held: number;
    off: number;

    /** The share of the pull past which the door is free. */
    release: number;
  };

  /** What holds a belt beside a seat. */
  belt: {
    /** The guide inside its pillar's middle. */
    inside: number;

    /** A rear reel's middle ahead of the rear wheelhouse. */
    clear: number;

    /** The guide ahead of a pillar's middle, and ahead of a partition's rear. */
    aheadPillar: number;
    aheadPartition: number;

    /** A partition's guide above the floor, and the stowed tongue below the guide. */
    guideHeight: number;
    rest: number;

    /** Width, height and depth of the reel, the guide and the lower anchor. */
    reel: readonly [number, number, number];
    guide: readonly [number, number, number];
    lower: readonly [number, number, number];

    /** The buckle's width, depth and height, and the free room in its openings. */
    buckle: { width: number; depth: number; height: number };
    fit: number;

    /** The release button beside the mouth and its travel. */
    button: { x: number; width: number; height: number; depth: number; press: number };

    /** The buckle's stalk. */
    stalk: number;

    /** A front buckle ahead of the cushion's rear edge, beside it and below its top. */
    front: { ahead: number; beside: number; below: number };

    /** A rear buckle from the bench's middle, ahead of its rear edge, over it, and the stalk in it. */
    rear: { apart: number; ahead: number; above: number; sunk: number };
  };

  /**
   * How dense the windows, the seats, the bright metal, the wheels with their tyres and the engine
   * are beside the body, whose density is 1.
   */
  density: { glass: number; cloth: number; metal: number; tyre: number; engine: number };
}
