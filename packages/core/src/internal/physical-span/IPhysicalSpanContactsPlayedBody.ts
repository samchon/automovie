/** A body whose response may play, with its own colliders. */
export interface IPhysicalSpanContactsPlayedBody {
  id: string;
  at: number;
  colliders: ReadonlyMap<string, number> | undefined;
}
