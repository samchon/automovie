import type {
  IAutoMovieContactReceipt,
  IAutoMovieRecordPhysicalContact,
} from "@automovie/interface";

import { recordContact } from "./recordContact";

export function recordPhysicalContact(
  input: IAutoMovieRecordPhysicalContact.IInput,
): IAutoMovieContactReceipt {
  return recordContact(
    input.a,
    input.b,
    JSON.stringify(input.a),
    JSON.stringify(input.b),
    input,
  );
}
