import type { IBoatForm } from "./IBoatForm";
import type { ISweptBoatPartInput } from "./ISweptBoatPartInput";

export interface IOwnBoatPartInput extends ISweptBoatPartInput {
  readonly kind: "own";
  readonly name?: string;
  readonly form: IBoatForm;
}
