import type { IAutoMovieModelSource } from "@automovie/interface";

/** The source of the bands of each kind, which several kinds may share. */
export const CART_SOURCES: Readonly<
  Record<
    | "trolley"
    | "barrow"
    | "intro"
    | "multi"
    | "rickshaw"
    | "chariot"
    | "limber"
    | "wagon"
    | "brougham",
    IAutoMovieModelSource
  >
> = {
  trolley: {
    type: "web",
    title: "Wanzl EL series shopping trolleys",
    address: "https://www.wanzl.com/en_DE/products/trolleys/shopping-trolleys/various-shopping-trolleys/el-series~p390",
  },
  barrow: {
    type: "web",
    title: "Matador M-130-L4 wheelbarrow data sheet",
    address: "https://bati-avenue.com/media/akeneo_connector/media_files/1/0/10868_M_130_L4_EN_Data_sheet_final_1_f9d6.pdf",
  },
  intro: {
    type: "web",
    title: "Bennington Intro 2 Wheeler",
    address: "https://www.benningtoncarriages.co.uk/carriages/starter-carriage/bennington-intro-2-wheeler",
    reads: "the 14.2 to 15.2 hh size: wheels 94 cm, track 137 cm, 110 kg",
  },
  multi: {
    type: "web",
    title: "Gypsy Horses, multi-use cart",
    address: "https://www.gypsyhorses.com/sales/cart.htm",
    reads: "a two-wheeled cart for horses of 14.2 to 16.3 hh: wheels 43 in, 57 in hub to hub, shafts 89.5 and 93.5 in",
  },
  rickshaw: {
    type: "several",
    sources: [
      {
        type: "web",
        title: "Powerhouse, jinrikisha 245268",
        address: "https://collection.powerhouse.com.au/object/245268",
        reads: "1350 x 900 x 2150 mm",
      },
      {
        type: "web",
        title: "Edo-Tokyo Museum, rickshaw 89210382",
        address: "https://www.edohakuarchives.jp/detail-103045.html",
        reads: "102 x 213 x 197 cm, wheels 108 cm",
      },
      {
        type: "web",
        title: "Edo-Tokyo Museum, rickshaw 90360001",
        address: "https://museumcollection.tokyo/en/works/6541188",
        reads: "183 x 107 x 198 cm",
      },
      {
        type: "web",
        title: "Industrial History of Hong Kong Group, Hong Kong rickshaw design",
        address: "https://industrialhistoryhk.org/hong-kong-rickshaw-design/",
        reads: "the public rickshaw rules of 1882 as The China Mail gave them, wheels 3 ft 6 in",
      },
    ],
  },
  chariot: {
    type: "several",
    sources: [
      {
        type: "web",
        title: "J. Crouwel, Studying the Six Chariots from the Tomb of Tutankhamun - An Update, Chasing Chariots (Sidestone 2013)",
        address: "https://www.sidestone.com/openaccess/9789088902093.pdf",
        reads: "pp. 81-82",
      },
      {
        type: "web",
        title: "Griffith Institute, Carter's measurements, TAA i.3.8.17",
        address: "https://tutankhamun.griffith.ox.ac.uk/scientific-notes/taa-i38-chariots/taa-i3817",
      },
    ],
  },
  limber: {
    type: "web",
    title: "The Ordnance Manual for the Use of the Officers of the United States Army (1861), p. 74, the field carriages' table",
    address: "https://archive.org/details/cu31924031187887/page/74",
  },
  wagon: {
    type: "web",
    title: "Specifications for Six-Mule United States Army Wagon (Covered), Quartermaster's Department, Specifications for Means of Transportation (1882), pp. 1-7",
    address: "https://archive.org/details/specificationsf02deptgoog/page/n13",
  },
  brougham: {
    type: "several",
    sources: [
      {
        type: "web",
        title: "The Henry Ford, the Brewster brougham of 1893",
        address: "https://www.thehenryford.org/collections/explore/artifact/33937",
        reads: "H 78.5 in, W 68 in, L 145.5 in, wheelbase 91.5 in, wheels 36.5 and 48.25 in",
      },
      {
        type: "web",
        title: "The Henry Ford, the Miner, Stevens brougham of 1840-1860",
        address: "https://www.thehenryford.org/collections/explore/artifact/7881",
        reads: "H 79 in, W 69 in, L 153 in, wheels 42 and 50 in, wheelbase 105 in",
      },
      {
        type: "web",
        title: "York Castle Museum, the Peters bow-fronted double brougham of 1880",
        address: "https://thecarriagefoundation.org.uk/item/bow-fronted-double-brougham",
        reads: "H 6 ft 2 in, L 11 ft 7 in, W 5 ft 5 in, wheels 3 ft and 3 ft 8 in",
      },
    ],
  },
};
