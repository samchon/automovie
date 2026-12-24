import type { IAutoMovieHumanDentition, IAutoMovieHumanOralAnatomy } from "@automovie/interface";

/** What the mouth is placed from and what the placement returns. */
export namespace IHumanMouthConstruction {
  /** What the head hands the mouth. */
  export interface IInputs {
    /** Height of the stomion. */
    stomion: number;

    /** Half the mouth's width, midline to cheilion. */
    width: number;

    /** Upper vermilion height. */
    upper: number;

    /** Lower vermilion height. */
    lower: number;

    /** Rest gap of the lips. */
    gap: number;

    /** Height of the subnasale. */
    subnasale: number;

    /** The menton, the lowest point under the chin, `[x, y]` in the midsagittal plane. */
    menton: [number, number];

    /**
     * The soft-tissue cervical point, the corner between the floor under the
     * jaw and the neck's front, `[x, y]` in the midsagittal plane.
     */
    cervical: [number, number];

    /** Masculine (-1) to feminine (1). */
    sex: number;

    /** Greatest error of a point of the drawn skin that is allowed, metres. */
    accuracy: number;

    /** Teeth of the person, where they are measured. */
    dentition?: IAutoMovieHumanDentition;

    /** Forward place of the mandible's angles, the gonia. */
    gonion: number;

    /**
     * The jaw's centre of rotation as it opens, `[x, y]` in the midsagittal
     * plane.
     */
    jaw: [number, number];

    /**
     * Height of the lips' contact line at a share of the half width from the
     * midline.
     */
    contact(u: number): number;

    /** Forward coordinate of the skin at a height and a lateral place. */
    front(y: number, z: number): number;
  }

  /** The placed mouth. */
  export interface IOutput {
    /** The mouth. */
    mouth: IAutoMovieHumanOralAnatomy;
  }
}
