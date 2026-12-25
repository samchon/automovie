/** The places, sizes and angles of a flintlock, metres and degrees. */
export interface IFirearmFlintlock {
  /** The lock off the barrel's line toward `-X`. */
  side: number;

  /** The pan and the frizzen's pivot ahead of the touch hole. */
  pan: number;
  frizzen: number;

  /** The cock's pivot behind the touch hole. */
  cock: number;

  /** The pan above the barrel's line. */
  rise: number;

  /** The height of the frizzen and of the lock plate. */
  height: number;

  /** The lock plate's thickness. */
  plate: number;

  /** The pan's depth. */
  depth: number;

  /** The frizzen's thickness. */
  steel: number;

  /** The cock's radius. */
  jaw: number;

  /** The end of the cock's thumb piece from its head, up and back. */
  spur: Readonly<Record<"up" | "back", number>>;

  /** The cock's travel back from its fired rest to half cock, degrees. */
  half: number;

  /** Its travel to full cock, degrees. */
  full: number;

  /** The frizzen's opening, degrees. */
  open: number;
}
