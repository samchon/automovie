export interface IDinghyBuild {
  readonly stern: { readonly half: number; readonly keel: number };
  readonly flat: { readonly aft: number; readonly fore: number };
  readonly entry: { readonly along: number; readonly half: number; readonly keel: number };
  readonly bow: { readonly half: number; readonly keel: number };
  readonly section: { readonly chine: number; readonly flat: number; readonly inner: number; readonly strip: number };
  readonly floor: { readonly aft: { readonly along: number; readonly half: number }; readonly fore: { readonly along: number; readonly half: number } };
  readonly slide: number;
  readonly fit: number;
  readonly boardHead: number;
  readonly rudder: { readonly over: number; readonly low: number; readonly deep: number; readonly pins: readonly [number, number]; readonly pin: number; readonly lap: number };
  readonly tiller: { readonly thick: number; readonly root: number; readonly tip: number; readonly lap: number };
  readonly extension: { readonly swing: number; readonly raise: number; readonly lower: number; readonly grip: number; readonly hold: number };
  readonly rig: { readonly over: number; readonly hounds: number; readonly seam: number; readonly cloth: number; readonly stay: number; readonly under: number; readonly abaft: number; readonly jib: readonly [number, number] };
  readonly sheet: { readonly block: number; readonly post: number; readonly up: number; readonly ahead: number; readonly handUp: number; readonly handAhead: number; readonly spare: number; readonly swing: number; readonly raise: number; readonly lower: number };
}
