import type { ICarBeam } from "./ICarBeam";
import type { ICarHandle } from "./ICarHandle";
import type { ICarLenses } from "./ICarLenses";

/** Partial-override-friendly car build parameters, metres unless stated. */
export interface ICarBuild {
  readonly sheet: {
    readonly skin: number;
    readonly liner: number;
    readonly lip: number;
    readonly roof: number;
    readonly bumper: number;
    readonly floor: number;
    readonly pane: number;
    readonly wall: number;
    readonly rear: number;
    readonly partition: number;
    readonly bed: number;
  };
  readonly lamps: {
    readonly margin: number;
    readonly proud: number;
    readonly head: { readonly width: number; readonly height: number };
    readonly front: number;
    readonly rear: { readonly width: number; readonly height: number; readonly below: number; readonly indicator: number };
    readonly beam: ICarBeam;
    readonly lenses: ICarLenses;
  };
  readonly bonnet: { readonly lid: number; readonly inset: number; readonly perch: number };
  readonly engine: { readonly width: number; readonly height: number; readonly gap: number };
  readonly pillar: { readonly radius: number; readonly inset: number; readonly lean: number };
  readonly wiper: {
    readonly pivots: { readonly driver: number; readonly passenger: number };
    readonly foot: number;
    readonly wide: number;
    readonly high: number;
    readonly spindle: number;
    readonly arm: number;
    readonly blade: { readonly radius: number; readonly gap: number; readonly from: number; readonly held: number };
    readonly sweep: number;
  };
  readonly hub: { readonly cap: number; readonly share: number; readonly width: number };
  readonly door: {
    readonly panel: number;
    readonly skin: number;
    readonly glass: number;
    readonly inset: number;
    readonly gap: number;
    readonly rebate: number;
    readonly rod: number;
    readonly pocket: { readonly depth: number; readonly height: number };
  };
  readonly handle: ICarHandle;
  readonly sliding: {
    readonly panel: number;
    readonly seal: { readonly thickness: number; readonly lap: number };
    readonly release: number;
    readonly groove: number;
    readonly arm: { readonly depth: number; readonly height: number; readonly length: number };
  };
  readonly cargoHandle: { readonly mount: number; readonly depth: number; readonly standoff: number };
  readonly opening: { readonly cargoDoors: number; readonly tailgate: number };
  readonly boot: { readonly sedanLid: number; readonly hatchLid: number; readonly inset: number; readonly load: number };
  readonly seat: {
    readonly width: number;
    readonly depth: number;
    readonly cushion: number;
    readonly backHeight: number;
    readonly backDepth: number;
    readonly offset: number;
    readonly gap: number;
    readonly besideWheelhouse: number;
    readonly besideReel: number;
  };
  readonly steering: { readonly rim: number; readonly spoke: number; readonly column: number; readonly length: number };
  readonly horn: {
    readonly hub: number;
    readonly back: number;
    readonly face: number;
    readonly pad: number;
    readonly thickness: number;
    readonly room: number;
  };
  readonly stalk: {
    readonly radius: number;
    readonly behind: number;
    readonly root: number;
    readonly tip: number;
    readonly grip: number;
    readonly swing: number;
  };
  readonly shroud: { readonly width: number; readonly depth: number; readonly far: number; readonly near: number };
  readonly ignition: { readonly radius: number; readonly x: number; readonly z: number; readonly length: number; readonly turn: number };
  readonly pedal: {
    readonly accelerator: { readonly width: number; readonly depth: number };
    readonly foot: { readonly width: number; readonly depth: number };
    readonly thickness: number;
    readonly stem: number;
    readonly guide: number;
    readonly bore: number;
    readonly clear: number;
    readonly held: number;
    readonly past: number;
    readonly stay: number;
  };
  readonly console: { readonly width: number; readonly height: number; readonly length: number; readonly ahead: number };
  readonly gear: { readonly radius: number; readonly height: number; readonly ahead: number; readonly knob: number; readonly knobLength: number };
  readonly parking: {
    readonly radius: number;
    readonly beside: number;
    readonly behind: number;
    readonly rise: number;
    readonly ahead: number;
    readonly sleeve: number;
    readonly sleeveStart: number;
    readonly grip: number;
    readonly button: readonly [number, number, number];
    readonly holds: number;
  };
  readonly mirror: {
    readonly width: number;
    readonly height: number;
    readonly glass: number;
    readonly housing: readonly [number, number, number];
    readonly ahead: number;
    readonly below: number;
    readonly stem: number;
  };
  readonly doorMirror: {
    readonly width: number;
    readonly height: number;
    readonly glass: number;
    readonly housing: readonly [number, number, number];
    readonly outside: number;
    readonly behind: number;
    readonly arm: number;
    readonly root: number;
  };
  readonly latch: {
    readonly thickness: number;
    readonly height: number;
    readonly length: number;
    readonly drop: number;
    readonly ahead: number;
    readonly stemAhead: number;
    readonly stem: number;
    readonly cup: number;
    readonly bore: number;
    readonly foot: number;
    readonly held: number;
    readonly off: number;
    readonly release: number;
  };
  readonly belt: {
    readonly inside: number;
    readonly clear: number;
    readonly aheadPillar: number;
    readonly aheadPartition: number;
    readonly guideHeight: number;
    readonly rest: number;
    readonly reel: readonly [number, number, number];
    readonly guide: readonly [number, number, number];
    readonly lower: readonly [number, number, number];
    readonly buckle: { readonly width: number; readonly depth: number; readonly height: number };
    readonly fit: number;
    readonly button: { readonly x: number; readonly width: number; readonly height: number; readonly depth: number; readonly press: number };
    readonly stalk: number;
    readonly front: { readonly ahead: number; readonly beside: number; readonly below: number };
    readonly rear: { readonly apart: number; readonly ahead: number; readonly above: number; readonly sunk: number };
  };
  readonly density: {
    readonly glass: number;
    readonly cloth: number;
    readonly metal: number;
    readonly tyre: number;
    readonly engine: number;
  };
}
