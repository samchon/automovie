export interface IAircraftFittings {
  readonly leaf: { readonly play: number; readonly rail: number };
  readonly glass: { readonly windshield: number; readonly window: number };
  readonly handle: { readonly proud: number; readonly height: number; readonly length: number; readonly below: number; readonly ahead: number };
  readonly seat: { readonly cushion: number; readonly back: number; readonly base: { readonly width: number; readonly depth: number } };
  readonly yoke: {
    readonly column: number;
    readonly bar: number;
    readonly grip: { readonly diameter: number; readonly below: number; readonly above: number };
    readonly clear: number;
    readonly spare: number;
  };
  readonly pedal: { readonly width: number; readonly height: number; readonly thickness: number };
  readonly panel: { readonly thickness: number; readonly shield: number };
  readonly knob: { readonly diameter: number; readonly stem: number; readonly reach: number; readonly across: number; readonly below: number; readonly push: number; readonly turn: number };
}
