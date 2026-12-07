/**
 * The read model names each kind selects from in `MODELS`, `never` for a kind
 * without read models.
 */
export interface IHandheldDeviceKindModels {
  phone: never;
  camera: "grIII" | "x100vi";
  remote: never;
  tablet: "wifi" | "cellular";
  walkieTalkie: "nimh1400" | "liIon1600" | "liIon2250" | "liIon2900";
}
