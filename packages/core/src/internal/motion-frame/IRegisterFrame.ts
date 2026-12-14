import type { IEntityBinding } from "./IEntityBinding";

export type IRegisterFrame<Input> = (binding: IEntityBinding<Input>) => void;
