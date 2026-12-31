export interface IKayakPaddleBladeOutline {
  readonly root: number;
  readonly shoulder: { readonly along: number; readonly half: number; readonly rise: number };
  readonly round: { readonly along: number; readonly half: number; readonly rise: number };
  readonly tip: { readonly half: number; readonly rise: number };
}
