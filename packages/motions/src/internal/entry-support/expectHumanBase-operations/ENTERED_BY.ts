/** Commands that establish each supported entry base. */
export const ENTERED_BY: readonly {
  kind: "standing" | "seated" | "kneeling" | "lying";
  by: string;
}[] = [
  { kind: "standing", by: "a stand or a rise" },
  { kind: "seated", by: "a sit" },
  { kind: "kneeling", by: "a kneel" },
  { kind: "lying", by: "a lie down" },
];
