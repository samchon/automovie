export interface IKayakBuild {
  readonly stern: { readonly half: number; readonly high: number };
  readonly aft: { readonly along: number; readonly half: number; readonly keel: number };
  readonly cockpit: { readonly aft: number; readonly fore: number; readonly straight: number };
  readonly fore: { readonly along: number; readonly half: number; readonly keel: number };
  readonly bow: { readonly half: number; readonly high: number };
  readonly section: { readonly rim: number; readonly flat: number; readonly chine: number; readonly inner: number };
  readonly back: { readonly wide: number; readonly thick: number; readonly sunk: number; readonly behind: number; readonly recline: number };
  readonly brace: { readonly thick: number; readonly rail: number; readonly spare: number };
}
