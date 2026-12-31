export interface IHelicopterBuild {
  readonly mainRotor: { readonly blades: number; readonly pitch: number };
  readonly tailRotor: { readonly blades: number; readonly left: number; readonly right: number; readonly gearing: number; readonly shaft: number };
  readonly trailing: number;
  readonly thickest: number;
  readonly engine: number;
  readonly skin: number;
  readonly glass: number;
  readonly waist: number;
  readonly crossTube: number;
  readonly door: { readonly ahead: number; readonly front: number; readonly post: number; readonly rear: number; readonly sill: number; readonly header: number; readonly play: number; readonly rail: number; readonly swing: number };
  readonly handle: { readonly proud: number; readonly height: number; readonly length: number; readonly below: number; readonly inset: number };
  readonly seat: { readonly across: number; readonly width: number; readonly depth: number; readonly height: number; readonly cushion: number; readonly base: number; readonly back: number; readonly backThickness: number; readonly frontBehind: number; readonly rearBehind: number };
  readonly cyclic: { readonly ahead: number; readonly height: number; readonly reach: number; readonly radius: number; readonly grip: number; readonly pitch: number; readonly roll: number };
  readonly collective: { readonly beside: number; readonly height: number; readonly behind: number; readonly length: number; readonly grip: number; readonly radius: number; readonly rod: number; readonly raise: number };
  readonly pedals: { readonly ahead: number; readonly height: number; readonly apart: number; readonly width: number; readonly tall: number; readonly thickness: number; readonly travel: number };
  readonly console: { readonly ahead: number; readonly width: number; readonly height: number; readonly depth: number; readonly base: number };
}
