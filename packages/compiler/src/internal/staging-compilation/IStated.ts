/** Tells of one freedom of a body whether its value at a moment is stated by a base. */
export type IStated = (body: number, freedom: "root" | number) => boolean;
