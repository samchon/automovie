export interface IShipForm {
  readonly lines: "fine" | "round" | "square";
  readonly built: "wood" | "steel";
  readonly helm: "oar" | "wheel" | "house";
  readonly oars: boolean;
  readonly sails: boolean;
}
