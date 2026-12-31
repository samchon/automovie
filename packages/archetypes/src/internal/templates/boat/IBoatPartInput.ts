import type { ICanoePartInput } from "./ICanoePartInput";
import type { ILaunchPartInput } from "./ILaunchPartInput";
import type { IOwnBoatPartInput } from "./IOwnBoatPartInput";
import type { IRowboatPartInput } from "./IRowboatPartInput";

export type IBoatPartInput = IRowboatPartInput | ICanoePartInput | ILaunchPartInput | IOwnBoatPartInput;
